-- Two ways a referral enters the system without a report being digitalised first:
--
-- S02 retroactive emergency: the case was coordinated offline (WhatsApp, a
-- phone call, a field visit) and is entered afterwards with its true historical
-- date, landing directly in the queue it has actually reached.
-- S03 external agency intake: the agency booked an appointment without ERC
-- having a report on file, so the referral starts at awaiting notification with
-- that booking attached and the source recorded.
--
-- Both are kept out of create_patient_referral so the ordinary intake keeps its
-- behaviour, and both stamp the source into the snapshot so the record says how
-- it arrived.

create or replace function public.create_outside_referral(
  p_source text,
  p_patient_id text,
  p_name text,
  p_phone text,
  p_gender text,
  p_date_of_birth date,
  p_residence text,
  p_building text,
  p_apartment text,
  p_palestinian_id text,
  p_severity text,
  p_queue text,
  p_due_date date,
  p_hospital text,
  p_appointment_date date,
  p_intake_snapshot jsonb,
  p_requested_services text[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_patient uuid;
  v_referral uuid;
  v_snapshot jsonb;
  v_number text;
begin
  if not public.is_active_user() then
    raise exception 'Active application user required';
  end if;

  if p_source not in ('retroactive_offline', 'external_agency_no_report') then
    raise exception 'Unknown source for an outside referral';
  end if;

  if p_severity not in ('Emergency', 'Urgent', 'Routine') then
    raise exception 'A valid severity is required';
  end if;

  if p_source = 'retroactive_offline' then
    if p_queue not in (
      'Ready to Send', 'Awaiting Patient Notification', 'Appointment Reminders',
      'Follow-Up', 'Waiting for New Date'
    ) then
      raise exception 'A retroactive case lands in the queue it actually reached';
    end if;
    if p_due_date is null then
      raise exception 'The true date of the case is required';
    end if;
  else
    if coalesce(trim(p_hospital), '') = '' or p_appointment_date is null then
      raise exception 'An agency booking needs a hospital and an appointment date';
    end if;
  end if;

  if p_palestinian_id is not null and not public.is_valid_palestinian_id(p_palestinian_id) then
    raise exception 'Invalid Palestinian ID';
  end if;

  insert into public.patients (
    name, phone, gender, date_of_birth, residence, building, apartment,
    palestinian_id, patient_id
  )
  values (
    p_name, p_phone, p_gender, p_date_of_birth, p_residence, p_building, p_apartment,
    p_palestinian_id,
    coalesce(
      nullif(trim(coalesce(p_patient_id, '')), ''),
      'ERC-' || lpad(nextval('public.patient_number_seq')::text, 6, '0')
    )
  )
  returning id, patient_id into v_patient, v_number;

  v_snapshot := coalesce(p_intake_snapshot, '{}'::jsonb)
    || jsonb_build_object(
      'source', p_source,
      'recorded_at', now(),
      'historical_date', p_due_date,
      'patient_number', v_number
    );

  insert into public.referrals (patient_id, queue, severity, due_at, intake_snapshot)
  values (
    v_patient,
    case when p_source = 'external_agency_no_report' then 'Awaiting Patient Notification' else p_queue end,
    p_severity,
    case when p_source = 'external_agency_no_report' then p_appointment_date else p_due_date end,
    v_snapshot
  )
  returning id into v_referral;

  if p_requested_services is not null then
    insert into public.requested_services (referral_id, name)
    select v_referral, btrim(service)
    from unnest(p_requested_services) as service
    where btrim(service) <> '';
  end if;

  if p_source = 'external_agency_no_report' then
    insert into public.bookings (referral_id, hospital, appointment_date, revision, source)
    values (v_referral, btrim(p_hospital), p_appointment_date, 1,
            jsonb_build_object('source', p_source, 'recorded_by', (select auth.uid())));
  end if;

  insert into public.audit_events (
    actor_id, entity_type, entity_id, action, new_value
  )
  values (
    (select auth.uid()), 'referral', v_referral::text,
    case when p_source = 'external_agency_no_report' then 'referral_created_agency' else 'referral_created_retroactive' end,
    v_snapshot
  );

  return v_referral;
end;
$$;

grant execute on function public.create_outside_referral(
  text, text, text, text, text, date, text, text, text, text, text, text, date, text, date, jsonb, text[]
) to authenticated;
