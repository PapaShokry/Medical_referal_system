-- Clinical report scans.
--
-- The spec calls for a private bucket (erc-medical-reports) with time-limited
-- signed URLs. Private means: no anonymous access, and only an active
-- application user may read or write. Every volunteer can see every referral,
-- so "cannot see a referral" in practice means no active role, and that is what
-- these policies enforce.

insert into storage.buckets (id, name, public)
values ('erc-medical-reports', 'erc-medical-reports', false)
on conflict (id) do update set public = false;

drop policy if exists "active users read report scans" on storage.objects;
create policy "active users read report scans"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'erc-medical-reports' and public.is_active_user());

drop policy if exists "active users upload report scans" on storage.objects;
create policy "active users upload report scans"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'erc-medical-reports' and public.is_active_user());

drop policy if exists "active users replace report scans" on storage.objects;
create policy "active users replace report scans"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'erc-medical-reports' and public.is_active_user())
  with check (bucket_id = 'erc-medical-reports' and public.is_active_user());

-- Which scan belongs to which referral, so the record can list its own files
-- without guessing from a path.
create table if not exists public.report_scans (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text,
  byte_size bigint,
  uploaded_by uuid references public.application_users(id),
  created_at timestamptz not null default now()
);

alter table public.report_scans enable row level security;

drop policy if exists "active users read scan records" on public.report_scans;
create policy "active users read scan records"
  on public.report_scans for select to authenticated
  using (public.is_active_user());

drop policy if exists "active users add scan records" on public.report_scans;
create policy "active users add scan records"
  on public.report_scans for insert to authenticated
  with check (public.is_active_user());
