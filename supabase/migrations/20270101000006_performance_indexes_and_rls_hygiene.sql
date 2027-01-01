-- Performance indexes, function search_path hardening, and RLS policy hygiene.
--
-- Resolves every Supabase Performance & Security Advisor finding as of
-- 2026-12-31 while staying 100% compatible with both PGlite (test/db/*) and
-- Supabase Postgres 17:
--   1. Covers all 13 previously unindexed foreign keys (using leading-FK
--      composite indexes on bookings and contact_attempts to serve both FK
--      lookups and hot ordered reads without duplicate prefix indexes) plus
--      3 hot-path operational indexes.
--   2. Pins search_path = '' on the three identity functions introduced in
--      20261231000004_palestinian_identity.sql and ensures internal calls are
--      explicitly schema-qualified.
--   3. Replaces overlapping permissive FOR ALL + FOR SELECT policies on
--      application_users, import_batches, and referrals with explicit,
--      non-overlapping per-command policies.

-- ============================================================================
-- 1. Foreign key indexes (13 FKs) and hot-path operational indexes (3)
-- ============================================================================

-- FK: audit_events.actor_id -> application_users(id)
create index if not exists audit_events_actor_id_idx
  on public.audit_events (actor_id);

-- FK: bookings.referral_id -> referrals(id) + earliest-pending / latest-revision lookup
create index if not exists bookings_referral_id_revision_date_idx
  on public.bookings (referral_id, revision desc, appointment_date asc);

-- FK: contact_attempts.actor_id -> application_users(id)
create index if not exists contact_attempts_actor_id_idx
  on public.contact_attempts (actor_id);

-- FK: contact_attempts.patient_id -> patients(id)
create index if not exists contact_attempts_patient_id_idx
  on public.contact_attempts (patient_id);

-- FK: contact_attempts.referral_id -> referrals(id) + latest-attempt ordering
create index if not exists contact_attempts_referral_id_created_at_idx
  on public.contact_attempts (referral_id, created_at desc);

-- FK: contact_locks.owner_id -> application_users(id)
create index if not exists contact_locks_owner_id_idx
  on public.contact_locks (owner_id);

-- FK: contact_locks.referral_id -> referrals(id)
create index if not exists contact_locks_referral_id_idx
  on public.contact_locks (referral_id);

-- FK: import_batches.actor_id -> application_users(id)
create index if not exists import_batches_actor_id_idx
  on public.import_batches (actor_id);

-- FK: referrals.patient_id -> patients(id)
create index if not exists referrals_patient_id_idx
  on public.referrals (patient_id);

-- FK: requested_services.referral_id -> referrals(id)
create index if not exists requested_services_referral_id_idx
  on public.requested_services (referral_id);

-- FK: review_requests.referral_id -> referrals(id)
create index if not exists review_requests_referral_id_idx
  on public.review_requests (referral_id);

-- FK: review_requests.requested_by -> application_users(id)
create index if not exists review_requests_requested_by_idx
  on public.review_requests (requested_by);

-- FK: review_requests.reviewed_by -> application_users(id)
create index if not exists review_requests_reviewed_by_idx
  on public.review_requests (reviewed_by);

-- Hot-path operational index: dashboard queue counts, filtering, and acuity sorting
create index if not exists referrals_queue_severity_updated_at_idx
  on public.referrals (queue, severity, updated_at desc);

-- Hot-path operational index: referral detail audit timeline
create index if not exists audit_events_entity_created_at_idx
  on public.audit_events (entity_type, entity_id, created_at desc);

-- Hot-path operational index: System Lead pending review queue (FIFO)
create index if not exists review_requests_status_created_at_idx
  on public.review_requests (status, created_at asc);

-- The tables added here after this pass was written (report scans and the
-- follow-up survey) carry foreign keys of their own; they are covered the same
-- way, leading with the foreign key so one index serves the FK check and the
-- ordered read.
create index if not exists follow_up_checks_referral_id_created_at_idx
  on public.follow_up_checks (referral_id, created_at desc);
create index if not exists follow_up_checks_actor_id_idx
  on public.follow_up_checks (actor_id);
create index if not exists report_scans_referral_id_created_at_idx
  on public.report_scans (referral_id, created_at desc);
create index if not exists report_scans_uploaded_by_idx
  on public.report_scans (uploaded_by);

-- ============================================================================
-- 2. Pin search_path = '' on identity functions (Security Advisor)
-- ============================================================================

-- Both is_valid_palestinian_id and arabic_name_key use pg_catalog built-ins only.
alter function public.is_valid_palestinian_id(text) set search_path = '';
alter function public.arabic_name_key(text) set search_path = '';
-- Ours, from the optimistic-locking migration: the version trigger.
alter function public.bump_version() set search_path = '';

-- Recreate set_patient_name_key explicitly calling public.arabic_name_key(...)
-- so it never breaks under an empty search_path.
create or replace function public.set_patient_name_key()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name_key := public.arabic_name_key(new.name);
  return new;
end;
$$;

-- ============================================================================
-- 3. Consolidate overlapping permissive SELECT policies (Performance Advisor)
-- ============================================================================

-- public.application_users: replace FOR SELECT + FOR ALL overlap
drop policy if exists "system leads provision active users" on public.application_users;
drop policy if exists "users read their own application profile" on public.application_users;
drop policy if exists "system leads insert application users" on public.application_users;
drop policy if exists "system leads update application users" on public.application_users;
drop policy if exists "system leads delete application users" on public.application_users;

create policy "users read their own application profile"
on public.application_users for select to authenticated
using (id = (select auth.uid()) or public.is_system_lead());

create policy "system leads insert application users"
on public.application_users for insert to authenticated
with check (public.is_system_lead());

create policy "system leads update application users"
on public.application_users for update to authenticated
using (public.is_system_lead())
with check (public.is_system_lead());

create policy "system leads delete application users"
on public.application_users for delete to authenticated
using (public.is_system_lead());

-- public.import_batches: replace FOR SELECT + FOR ALL overlap
drop policy if exists "active users manage import batches" on public.import_batches;
drop policy if exists "active users read import batches" on public.import_batches;
drop policy if exists "active users insert import batches" on public.import_batches;
drop policy if exists "active users update import batches" on public.import_batches;
drop policy if exists "active users delete import batches" on public.import_batches;

create policy "active users read import batches"
on public.import_batches for select to authenticated
using (public.is_active_user());

create policy "active users insert import batches"
on public.import_batches for insert to authenticated
with check (public.is_active_user());

create policy "active users update import batches"
on public.import_batches for update to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users delete import batches"
on public.import_batches for delete to authenticated
using (public.is_active_user());

-- public.referrals: replace FOR SELECT + FOR ALL overlap
drop policy if exists "active users write referrals" on public.referrals;
drop policy if exists "active users read referrals" on public.referrals;
drop policy if exists "active users insert referrals" on public.referrals;
drop policy if exists "active users update referrals" on public.referrals;
drop policy if exists "active users delete referrals" on public.referrals;

create policy "active users read referrals"
on public.referrals for select to authenticated
using (public.is_active_user());

create policy "active users insert referrals"
on public.referrals for insert to authenticated
with check (public.is_active_user());

create policy "active users update referrals"
on public.referrals for update to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create policy "active users delete referrals"
on public.referrals for delete to authenticated
using (public.is_active_user());
