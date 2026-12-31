create or replace function public.apply_referral_lifecycle_action(
  p_referral_id uuid,
  p_action text,
  p_details jsonb default '{}'::jsonb
)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_queue text;
  v_pending_count integer;
  v_reason text;
  v_target_queue text;
  v_due_date date;
  v_hospital text;
  v_appointment_date date;
begin
  if not public.is_active_user() then
    raise exception 'Active application user required';
  end if;

  select queue into v_queue
  from public.referrals
  where id = p_referral_id;

  if v_queue is null then
    raise exception 'Referral not found';
  end if;

  if p_action = 'confirm_dispatch' then
    if v_queue <> 'Ready to Send' then
      raise exception 'Only Ready to Send referrals may be confirmed as dispatched';
    end if;
    update public.referrals
    set queue = 'Awaiting Booking', updated_at = now()
    where id = p_referral_id;
  elsif p_action = 'commit_booking' then
    if v_queue <> 'Awaiting Booking' then
      raise exception 'A booking can only be committed from Awaiting Booking';
    end if;
    v_hospital := nullif(trim(coalesce(p_details->>'hospital', '')), '');
    v_appointment_date := nullif(p_details->>'appointment_date', '')::date;
    if v_hospital is null or v_appointment_date is null then
      raise exception 'Hospital and appointment date are required';
    end if;
    insert into public.bookings (
      referral_id,
      hospital,
      appointment_date,
      revision,
      source
    )
    values (
      p_referral_id,
      v_hospital,
      v_appointment_date,
      coalesce((select max(revision) from public.bookings where referral_id = p_referral_id), 0) + 1,
      p_details
    );
    update public.referrals
    set queue = 'Awaiting Patient Notification',
        due_at = v_appointment_date,
        updated_at = now()
    where id = p_referral_id;
  elsif p_action = 'postpone' then
    if v_queue not in ('Appointment Reminders', 'Awaiting Patient Notification') then
      raise exception 'Postponement must originate from an active appointment queue';
    end if;
    v_appointment_date := nullif(p_details->>'new_date', '')::date;
    if v_appointment_date is not null then
      v_hospital := coalesce(
        nullif(trim(coalesce(p_details->>'hospital', '')), ''),
        (select hospital
         from public.bookings
         where referral_id = p_referral_id
         order by revision desc, created_at desc
         limit 1)
      );
      if v_hospital is null then
        raise exception 'A hospital is required to save a postponed booking';
      end if;
      insert into public.bookings (
        referral_id,
        hospital,
        appointment_date,
        revision,
        source
      )
      values (
        p_referral_id,
        v_hospital,
        v_appointment_date,
        coalesce((select max(revision) from public.bookings where referral_id = p_referral_id), 0) + 1,
        p_details
      );
      update public.referrals
      set queue = 'Awaiting Patient Notification',
          due_at = v_appointment_date,
          updated_at = now()
      where id = p_referral_id;
    else
      update public.referrals
      set queue = 'Waiting for New Date',
          updated_at = now()
      where id = p_referral_id;
    end if;
  elsif p_action = 'close' then
    if v_queue = 'Closed' then
      raise exception 'Referral is already Closed';
    end if;
    v_reason := nullif(trim(coalesce(p_details->>'reason', '')), '');
    select count(*) into v_pending_count
    from public.requested_services
    where referral_id = p_referral_id
      and pending;
    if v_pending_count > 0 and v_reason is null then
      raise exception 'A written closure reason is required';
    end if;
    if v_reason is null then
      raise exception 'A closure reason is required';
    end if;
    insert into public.review_requests (
      referral_id,
      kind,
      status,
      reason,
      payload,
      requested_by
    )
    values (
      p_referral_id,
      'closure',
      'pending',
      v_reason,
      p_details,
      (select auth.uid())
    );
  elsif p_action = 'reopen' then
    if v_queue <> 'Closed' then
      raise exception 'Only Closed referrals may be reopened';
    end if;
    v_target_queue := nullif(trim(coalesce(p_details->>'target_queue', '')), '');
    v_reason := nullif(trim(coalesce(p_details->>'reason', '')), '');
    v_due_date := nullif(p_details->>'due_date', '')::date;
    if v_target_queue is null or v_target_queue not in (
      'Ready to Send',
      'Awaiting Booking',
      'Awaiting Patient Notification',
      'Appointment Reminders',
      'Follow-Up',
      'Waiting for New Date'
    ) then
      raise exception 'A target active queue is required';
    end if;
    if v_reason is null then
      raise exception 'A written reopening reason is required';
    end if;
    if v_due_date is null then
      raise exception 'A newly relevant due date is required';
    end if;
    insert into public.review_requests (
      referral_id,
      kind,
      status,
      reason,
      payload,
      requested_by
    )
    values (
      p_referral_id,
      'reopening',
      'pending',
      v_reason,
      p_details,
      (select auth.uid())
    );
  else
    raise exception 'Unsupported referral lifecycle action';
  end if;

  insert into public.audit_events (
    actor_id,
    entity_type,
    entity_id,
    action,
    previous_value,
    new_value,
    reason
  )
  values (
    (select auth.uid()),
    'referral',
    p_referral_id::text,
    p_action,
    jsonb_build_object('queue', v_queue),
    jsonb_build_object(
      'queue',
      (select queue from public.referrals where id = p_referral_id),
      'details',
      p_details
    ),
    v_reason
  );

  return (select queue from public.referrals where id = p_referral_id);
end;
$$;

grant execute on function public.apply_referral_lifecycle_action(uuid, text, jsonb) to authenticated;

create or replace function public.decide_referral_review(
  p_review_id uuid,
  p_decision text,
  p_reason text default null
)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_kind text;
  v_status text;
  v_referral_id uuid;
  v_payload jsonb;
  v_target_queue text;
  v_due_date date;
  v_previous_queue text;
  v_previous_due date;
begin
  if not public.is_system_lead() then
    raise exception 'System Lead review authorization required';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'A valid review decision is required';
  end if;

  select kind, status, referral_id, payload
  into v_kind, v_status, v_referral_id, v_payload
  from public.review_requests
  where id = p_review_id
  for update;

  if v_status is null then
    raise exception 'Review request not found';
  end if;
  if v_status <> 'pending' then
    raise exception 'Review request has already been decided';
  end if;

  select queue, due_at
  into v_previous_queue, v_previous_due
  from public.referrals
  where id = v_referral_id
  for update;

  update public.review_requests
  set status = p_decision,
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      reason = coalesce(nullif(trim(coalesce(p_reason, '')), ''), reason)
  where id = p_review_id
    and status = 'pending';

  if not found then
    raise exception 'Review request has already been decided';
  end if;

  if p_decision = 'approved' and v_kind = 'closure' then
    update public.referrals
    set queue = 'Closed', updated_at = now()
    where id = v_referral_id;
  elsif p_decision = 'approved' and v_kind = 'reopening' then
    v_target_queue := nullif(trim(coalesce(v_payload->>'target_queue', '')), '');
    v_due_date := nullif(v_payload->>'due_date', '')::date;
    if v_target_queue not in (
      'Ready to Send',
      'Awaiting Booking',
      'Awaiting Patient Notification',
      'Appointment Reminders',
      'Follow-Up',
      'Waiting for New Date'
    ) or v_due_date is null then
      raise exception 'Approved reopening payload is incomplete';
    end if;
    update public.referrals
    set queue = v_target_queue,
        due_at = v_due_date,
        updated_at = now()
    where id = v_referral_id;
  end if;

  if p_decision = 'approved' and v_kind in ('closure', 'reopening') then
    insert into public.audit_events (
      actor_id,
      entity_type,
      entity_id,
      action,
      previous_value,
      new_value,
      reason
    )
    values (
      (select auth.uid()),
      'referral',
      v_referral_id::text,
      v_kind || '_review_approved',
      jsonb_build_object('queue', v_previous_queue, 'due_at', v_previous_due),
      jsonb_build_object(
        'queue',
        (select queue from public.referrals where id = v_referral_id),
        'due_at',
        (select due_at from public.referrals where id = v_referral_id)
      ),
      p_reason
    );
  end if;

  insert into public.audit_events (
    actor_id,
    entity_type,
    entity_id,
    action,
    previous_value,
    new_value,
    reason
  )
  values (
    (select auth.uid()),
    'review_request',
    p_review_id::text,
    'review_' || p_decision,
    jsonb_build_object('status', v_status),
    jsonb_build_object(
      'status', p_decision,
      'kind', v_kind,
      'referral_id', v_referral_id
    ),
    p_reason
  );

  return p_decision;
end;
$$;

grant execute on function public.decide_referral_review(uuid, text, text) to authenticated;
