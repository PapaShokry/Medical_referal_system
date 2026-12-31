-- Identity rules ported from the ERC registration form, enforced in the database
-- as well as in the application. The application refuses bad input with a
-- readable message; the database refuses it even if something else writes.

-- Nine digits, not the all-zero placeholder, and the Luhn check the form uses:
-- weights 1,2,1,2,1,2,1,2,1, subtract nine from any product above nine, total
-- divisible by ten.
create or replace function public.is_valid_palestinian_id(p_value text)
returns boolean
language plpgsql
immutable
as $$
declare
  v_total integer := 0;
  v_product integer;
  v_weights integer[] := array[1, 2, 1, 2, 1, 2, 1, 2, 1];
  i integer;
begin
  if p_value is null or p_value !~ '^[0-9]{9}$' or p_value = '000000000' then
    return false;
  end if;
  for i in 1..9 loop
    v_product := substr(p_value, i, 1)::integer * v_weights[i];
    v_total := v_total + case when v_product > 9 then v_product - 9 else v_product end;
  end loop;
  return v_total % 10 = 0;
end;
$$;

-- A comparison key for duplicate detection only. The stored name keeps exactly
-- what was typed; this strips diacritics and tatweel, unifies the alef forms,
-- alef maqsura and taa marbuta, and collapses whitespace.
create or replace function public.arabic_name_key(p_value text)
returns text
language sql
immutable
as $$
  select nullif(
    btrim(
      regexp_replace(
        translate(
          regexp_replace(coalesce(p_value, ''), '[\u064B-\u0652\u0670\u0653-\u0655\u0640]', '', 'g'),
          E'\u0622\u0623\u0625\u0671\u0649\u0629',
          E'\u0627\u0627\u0627\u0627\u064A\u0647'
        ),
        '\s+', ' ', 'g'
      )
    ),
    ''
  );
$$;

alter table public.patients
  add column if not exists palestinian_id text,
  add column if not exists name_key text;

alter table public.patients
  drop constraint if exists patients_palestinian_id_valid;
alter table public.patients
  add constraint patients_palestinian_id_valid
  check (palestinian_id is null or public.is_valid_palestinian_id(palestinian_id));

create index if not exists patients_name_key_idx on public.patients (name_key);

create or replace function public.set_patient_name_key()
returns trigger
language plpgsql
as $$
begin
  new.name_key := public.arabic_name_key(new.name);
  return new;
end;
$$;

drop trigger if exists set_patient_name_key on public.patients;
create trigger set_patient_name_key
before insert or update of name on public.patients
for each row execute function public.set_patient_name_key();

update public.patients set name_key = public.arabic_name_key(name) where name_key is null;

-- The intake RPC records the Palestinian ID with the patient it creates.
drop function if exists public.create_patient_referral(
  uuid, text, text, text, text, date, text, text, text, text, jsonb, text[]
);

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
  p_requested_services text[],
  p_palestinian_id text default null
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

  if p_palestinian_id is not null and not public.is_valid_palestinian_id(p_palestinian_id) then
    raise exception 'Invalid Palestinian ID';
  end if;

  if p_existing_patient_id is not null then
    select id into v_patient_id
    from public.patients
    where id = p_existing_patient_id
      and patient_id = trim(p_patient_id);

    if v_patient_id is null then
      raise exception 'Selected patient profile not found';
    end if;

    update public.patients
    set palestinian_id = coalesce(p_palestinian_id, palestinian_id),
        updated_at = now()
    where id = v_patient_id;
  else
    insert into public.patients (
      patient_id, name, phone, gender, date_of_birth, residence, building, apartment, palestinian_id
    )
    values (
      trim(p_patient_id), p_name, p_phone, p_gender, p_date_of_birth, p_residence, p_building, p_apartment, p_palestinian_id
    )
    returning id into v_patient_id;
  end if;

  insert into public.referrals (patient_id, queue, severity, intake_snapshot)
  values (v_patient_id, 'Ready to Send', p_severity, p_intake_snapshot)
  returning id into v_referral_id;

  foreach v_service in array coalesce(p_requested_services, array[]::text[])
  loop
    if nullif(trim(v_service), '') is not null then
      insert into public.requested_services (referral_id, name, pending)
      values (v_referral_id, trim(v_service), true);
    end if;
  end loop;

  insert into public.audit_events (actor_id, entity_type, entity_id, action, previous_value, new_value)
  values (
    (select auth.uid()),
    'referral',
    v_referral_id::text,
    'referral_created',
    null,
    jsonb_build_object('patient_id', v_patient_id, 'severity', p_severity, 'intake_snapshot', p_intake_snapshot)
  );

  return v_referral_id;
end;
$$;

grant execute on function public.create_patient_referral(
  uuid, text, text, text, text, date, text, text, text, text, jsonb, text[], text
) to authenticated;
