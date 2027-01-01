-- The transitions after booking: the ones that move a referral once it has been
-- booked, notified, attended or missed.
--
-- They live in their own function rather than growing
-- apply_referral_lifecycle_action, so the five actions already in use keep the
-- exact behaviour they have today. The rules here mirror src/lib/lifecycle.ts;
-- if the two ever disagree, the table is the intent and this is the enforcement.

create or replace function public.apply_referral_stage_action(
  p_referral_id uuid,
  p_action text,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_queue text;
  v_reason text;
  v_target text;
  v_confirmer text;
  v_relationship text;
  v_hospital text;
  v_new_date date;
  v_next_followup date;
  v_due date;
  v_appointment date;
begin
  if not public.is_active_user() then
    raise exception 'Active application user required';
  end if;

  select queue into v_queue from public.referrals where id = p_referral_id;
  if v_queue is null then
    raise exception 'Referral not found';
  end if;

  v_reason := nullif(trim(coalesce(p_details->>'reason', '')), '');
  v_target := nullif(trim(coalesce(p_details->>'target_queue', '')), '');
  v_confirmer := nullif(trim(coalesce(p_details->>'confirmer_name', '')), '');
  v_relationship := nullif(trim(coalesce(p_details->>'confirmer_relationship', '')), '');
  v_hospital := nullif(trim(coalesce(p_details->>'hospital', '')), '');
  v_new_date := nullif(p_details->>'new_date', '')::date;
  v_next_followup := nullif(p_details->>'next_followup_date', '')::date;
  v_due := nullif(p_details->>'due_date', '')::date;

  select appointment_date into v_appointment
  from public.bookings
  where referral_id = p_referral_id
  order by revision desc
  limit 1;

  if p_action = 'mark_sent' then
    if v_queue <> 'Awaiting Patient Notification' then
      raise exception 'A sent message can only be recorded while awaiting notification';
    end if;
    -- Try again tomorrow on the Cairo calendar.
    update public.referrals
    set due_at = ((now() at time zone 'Africa/Cairo')::date + 1),
        updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'confirm_notification' then
    if v_queue <> 'Awaiting Patient Notification' then
      raise exception 'A confirmation can only be recorded while awaiting notification';
    end if;
    if v_confirmer is null then
      raise exception 'The name of the person who confirmed is required';
    end if;
    insert into public.contact_attempts (
      patient_id, referral_id, channel, outcome, details, confirmer_name,
      confirmer_relationship, actor_id
    )
    select r.patient_id, p_referral_id, 'Phone', 'Confirmed',
           nullif(trim(coalesce(p_details->>'details', '')), ''),
           v_confirmer, v_relationship, (select auth.uid())
    from public.referrals r where r.id = p_referral_id;
    update public.referrals
    set queue = 'Appointment Reminders',
        due_at = coalesce(v_appointment, (now() at time zone 'Africa/Cairo')::date),
        updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'appointment_unreached' then
    if v_queue <> 'Appointment Reminders' then
      raise exception 'An unreached appointment can only be recorded in the reminder queue';
    end if;
    update public.referrals
    set due_at = ((now() at time zone 'Africa/Cairo')::date + 1),
        updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'attended' then
    if v_queue <> 'Appointment Reminders' then
      raise exception 'Attendance can only be recorded in the reminder queue';
    end if;
    if v_next_followup is null then
      raise exception 'A next follow-up date is required after attendance';
    end if;
    update public.referrals
    set queue = 'Follow-Up', due_at = v_next_followup, updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'did_not_attend' then
    if v_queue <> 'Appointment Reminders' then
      raise exception 'A missed appointment can only be recorded in the reminder queue';
    end if;
    if v_reason is null then
      raise exception 'A reason is required when the patient did not attend';
    end if;
    if v_target is not null and v_target not in ('Follow-Up', 'Waiting for New Date') then
      raise exception 'A missed appointment goes to Follow-Up or Waiting for New Date';
    end if;
    update public.referrals
    set queue = coalesce(v_target, 'Follow-Up'),
        due_at = coalesce(v_due, (now() at time zone 'Africa/Cairo')::date),
        updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'agency_check' then
    if v_queue <> 'Waiting for New Date' then
      raise exception 'An agency check only applies while waiting for a new date';
    end if;
    if v_hospital is null or v_new_date is null then
      raise exception 'A hospital and a new date are required';
    end if;
    insert into public.bookings (referral_id, hospital, appointment_date, revision, source)
    values (
      p_referral_id, v_hospital, v_new_date,
      coalesce((select max(revision) from public.bookings where referral_id = p_referral_id), 0) + 1,
      p_details
    );
    update public.referrals
    set queue = 'Awaiting Patient Notification', due_at = v_new_date, updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'follow_up_check' then
    if v_queue <> 'Follow-Up' then
      raise exception 'A follow-up check only applies in the follow-up queue';
    end if;
    update public.referrals
    set due_at = coalesce(v_next_followup, due_at), updated_at = now()
    where id = p_referral_id;

  elsif p_action = 'transfer_queue' then
    if v_queue = 'Closed' then
      raise exception 'A closed referral is reopened, not transferred';
    end if;
    if v_target is null or v_target not in (
      'Ready to Send', 'Awaiting Booking', 'Awaiting Patient Notification',
      'Appointment Reminders', 'Follow-Up', 'Waiting for New Date'
    ) then
      raise exception 'A target active queue is required';
    end if;
    if v_reason is null then
      raise exception 'A written reason is required to move a referral';
    end if;
    update public.referrals
    set queue = v_target, due_at = coalesce(v_due, due_at), updated_at = now()
    where id = p_referral_id;

  else
    raise exception 'Unsupported referral stage action';
  end if;

  insert into public.audit_events (
    actor_id, entity_type, entity_id, action, previous_value, new_value, reason
  )
  values (
    (select auth.uid()),
    'referral',
    p_referral_id::text,
    'stage_' || p_action,
    jsonb_build_object('queue', v_queue),
    jsonb_build_object('queue', coalesce(v_target, v_queue), 'details', p_details),
    v_reason
  );
end;
$$;

grant execute on function public.apply_referral_stage_action(uuid, text, jsonb) to authenticated;
