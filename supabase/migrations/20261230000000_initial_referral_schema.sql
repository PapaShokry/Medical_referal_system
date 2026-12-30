create table if not exists public.application_users (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('volunteer', 'system_lead')),
  active boolean not null default true,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  patient_id text not null,
  name text,
  gender text,
  date_of_birth date,
  phone text,
  whatsapp text,
  residence text,
  building text,
  apartment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists patients_patient_id_uidx on public.patients(patient_id);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  queue text not null,
  severity text not null check (severity in ('Emergency', 'Urgent', 'Routine')),
  due_at date,
  intake_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.requested_services (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id) on delete cascade,
  name text not null,
  outcome text,
  pending boolean not null default true
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id) on delete cascade,
  agency_booking_id text,
  hospital text not null,
  appointment_date date not null,
  appointment_time time,
  revision integer not null default 1,
  source jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_attempts (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  referral_id uuid references public.referrals(id),
  channel text not null check (channel in ('Phone', 'WhatsApp')),
  outcome text not null,
  details text,
  retry_date date,
  confirmer_name text,
  confirmer_relationship text,
  actor_id uuid not null references public.application_users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.contact_locks (
  patient_id uuid primary key references public.patients(id) on delete cascade,
  owner_id uuid not null references public.application_users(id),
  referral_id uuid references public.referrals(id),
  started_at timestamptz not null default now()
);

create table if not exists public.review_requests (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id) on delete cascade,
  kind text not null check (kind in ('closure', 'reopening', 'identity_correction', 'merge')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text not null,
  payload jsonb not null default '{}'::jsonb,
  requested_by uuid not null references public.application_users(id),
  reviewed_by uuid references public.application_users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.application_users(id),
  entity_type text not null,
  entity_id text not null,
  action text not null,
  previous_value jsonb,
  new_value jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  status text not null check (status in ('Draft', 'Under Review', 'Partially Committed', 'Completed', 'Cancelled')),
  source_format text not null,
  filename text,
  source_fingerprint text,
  actor_id uuid not null references public.application_users(id),
  created_at timestamptz not null default now()
);

alter table public.application_users enable row level security;
alter table public.patients enable row level security;
alter table public.referrals enable row level security;
alter table public.requested_services enable row level security;
alter table public.bookings enable row level security;
alter table public.contact_attempts enable row level security;
alter table public.contact_locks enable row level security;
alter table public.review_requests enable row level security;
alter table public.audit_events enable row level security;
alter table public.import_batches enable row level security;

create or replace function public.is_active_user()
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.application_users
    where id = (select auth.uid()) and active
  );
$$;

create or replace function public.is_system_lead()
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.application_users
    where id = (select auth.uid()) and active and role = 'system_lead'
  );
$$;

create policy "active users read operational records"
on public.patients for select to authenticated
using (public.is_active_user());

create policy "active users write operational records"
on public.patients for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users read referrals"
on public.referrals for select to authenticated
using (public.is_active_user());

create policy "active users write referrals"
on public.referrals for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users read and write requested services"
on public.requested_services for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users read and write bookings"
on public.bookings for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users read and write contact attempts"
on public.contact_attempts for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users read and write contact locks"
on public.contact_locks for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users read review requests"
on public.review_requests for select to authenticated
using (public.is_active_user());

create policy "system leads decide review requests"
on public.review_requests for update to authenticated
using (public.is_system_lead())
with check (public.is_system_lead());

create policy "active users read audit history"
on public.audit_events for select to authenticated
using (public.is_active_user());

create policy "active users append audit history"
on public.audit_events for insert to authenticated
with check (public.is_active_user());

create policy "active users read import batches"
on public.import_batches for select to authenticated
using (public.is_active_user());

create policy "active users manage import batches"
on public.import_batches for all to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "users read their own application profile"
on public.application_users for select to authenticated
using (id = (select auth.uid()) or public.is_system_lead());

create policy "system leads provision active users"
on public.application_users for all to authenticated
using (public.is_system_lead())
with check (public.is_system_lead());
