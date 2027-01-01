-- S17: the quality follow-up as a survey, not a free-text check.
--
-- After care, the volunteer records how the patient is doing, whether more care
-- is needed, and when to look again. The spec makes the next date mandatory when
-- more care is needed, so the table refuses that combination without it.

create table if not exists public.follow_up_checks (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id) on delete cascade,
  health_status text not null,
  needs_more_care boolean not null default false,
  next_followup_date date,
  complaints text,
  notes text,
  actor_id uuid references public.application_users(id),
  created_at timestamptz not null default now(),
  constraint follow_up_next_date_when_more_care
    check (not needs_more_care or next_followup_date is not null)
);

alter table public.follow_up_checks enable row level security;

drop policy if exists "active users read follow up checks" on public.follow_up_checks;
create policy "active users read follow up checks"
  on public.follow_up_checks for select to authenticated
  using (public.is_active_user());

drop policy if exists "active users record follow up checks" on public.follow_up_checks;
create policy "active users record follow up checks"
  on public.follow_up_checks for insert to authenticated
  with check (public.is_active_user());
