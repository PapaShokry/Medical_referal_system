create or replace function public.create_patient_referral(
  p_existing_patient_id uuid,
  p_patient_id text,
  p_name text,
  p_phone text,
  p_gender text,
  p_date_of_birth date,
  p_residence text,
  p_building text,
  p_apartment text,
  p_severity text,
  p_intake_snapshot jsonb,
  p_requested_services text[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_patient_id uuid;
  v_referral_id uuid;
  v_service text;
begin
  if nullif(trim(p_patient_id), '') is null then
    raise exception 'A patient ID is required';
  end if;

  if not public.is_active_user() then
    raise exception 'Active application user required';
  end if;

  if p_severity not in ('Emergency', 'Urgent', 'Routine') then
    raise exception 'Invalid referral severity';
  end if;

  if p_existing_patient_id is not null then
    select id into v_patient_id
    from public.patients
    where id = p_existing_patient_id
      and patient_id = trim(p_patient_id);

    if v_patient_id is null then
      raise exception 'Selected patient profile not found';
    end if;
  else
    insert into public.patients (
      patient_id,
      name,
      phone,
      gender,
      date_of_birth,
      residence,
      building,
      apartment
    )
    values (
      trim(p_patient_id),
      p_name,
      p_phone,
      p_gender,
      p_date_of_birth,
      p_residence,
      p_building,
      p_apartment
    )
    returning id into v_patient_id;

    insert into public.audit_events (
      actor_id,
      entity_type,
      entity_id,
      action,
      previous_value,
      new_value
    )
    values (
      (select auth.uid()),
      'patient',
      v_patient_id::text,
      'patient_created',
      null,
      jsonb_build_object(
        'patient_id', trim(p_patient_id),
        'name', p_name,
        'phone', p_phone
      )
    );
  end if;

  insert into public.referrals (
    patient_id,
    queue,
    severity,
    intake_snapshot
  )
  values (
    v_patient_id,
    'Ready to Send',
    p_severity,
    p_intake_snapshot
  )
  returning id into v_referral_id;

  foreach v_service in array coalesce(p_requested_services, array[]::text[])
  loop
    if nullif(trim(v_service), '') is not null then
      insert into public.requested_services (
        referral_id,
        name,
        pending
      )
      values (
        v_referral_id,
        trim(v_service),
        true
      );
    end if;
  end loop;

  insert into public.audit_events (
    actor_id,
    entity_type,
    entity_id,
    action,
    previous_value,
    new_value
  )
  values (
    (select auth.uid()),
    'referral',
    v_referral_id::text,
    'referral_created',
    null,
    jsonb_build_object(
      'patient_id', v_patient_id,
      'severity', p_severity,
      'intake_snapshot', p_intake_snapshot
    )
  );

  return v_referral_id;
end;
$$;

grant execute on function public.create_patient_referral(
  uuid,
  text,
  text,
  text,
  text,
  date,
  text,
  text,
  text,
  text,
  jsonb,
  text[]
) to authenticated;
