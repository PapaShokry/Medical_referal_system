-- A volunteer may change the name other volunteers see, and nothing else.
--
-- Until now only System Leads could write to application_users, so a volunteer's
-- own update matched no row under RLS and was dropped without an error: the
-- screen said "saved" and nothing had changed. The policy below allows the row;
-- the trigger below stops the row's role or active flag moving with it.

drop policy if exists "users update their own display name" on public.application_users;
create policy "users update their own display name"
  on public.application_users
  for update
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create or replace function public.guard_own_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_system_lead() then
    return new;
  end if;
  if new.role is distinct from old.role or new.active is distinct from old.active then
    raise exception 'Only a System Lead can change a role or activate an account';
  end if;
  if new.display_name is null or btrim(new.display_name) = '' then
    raise exception 'A display name is required';
  end if;
  return new;
end;
$$;

drop trigger if exists application_users_guard_own_profile on public.application_users;
create trigger application_users_guard_own_profile
  before update on public.application_users
  for each row execute function public.guard_own_profile_update();
