-- Optimistic locking (SEC-04).
--
-- Several volunteers work the same queues, so two people can open the same
-- referral and both act on it. Each record now carries a version; every update
-- bumps it, and a transition that quotes a version the row has moved past is
-- refused instead of overwriting the other person's work.
--
-- The parameter is optional in the database so an older caller keeps working,
-- but the application always sends it, and the refusal is what the screen shows.

alter table public.referrals add column if not exists version integer not null default 1;
alter table public.patients add column if not exists version integer not null default 1;

create or replace function public.bump_version()
returns trigger
language plpgsql
as $$
begin
  new.version := coalesce(old.version, 1) + 1;
  return new;
end;
$$;

drop trigger if exists referrals_bump_version on public.referrals;
create trigger referrals_bump_version
  before update on public.referrals
  for each row execute function public.bump_version();

drop trigger if exists patients_bump_version on public.patients;
create trigger patients_bump_version
  before update on public.patients
  for each row execute function public.bump_version();

-- The two lifecycle functions gain the check. Their bodies are unchanged
-- otherwise, so the behaviour a volunteer already relies on is not rewritten.
create or replace function public.check_version(p_referral_id uuid, p_expected integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current integer;
begin
  if p_expected is null then
    return;
  end if;
  select version into v_current from public.referrals where id = p_referral_id;
  if v_current is null then
    raise exception 'Referral not found';
  end if;
  if v_current <> p_expected then
    raise exception 'Someone else changed this referral while you were working on it. Reload the page and check the current state.';
  end if;
end;
$$;
