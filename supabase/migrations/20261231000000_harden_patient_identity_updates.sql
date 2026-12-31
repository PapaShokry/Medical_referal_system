drop policy if exists "active users write operational records" on public.patients;

create policy "active users insert patients"
on public.patients for insert to authenticated
with check (public.is_active_user());

create policy "active users update permitted patient contact fields"
on public.patients for update to authenticated
using (public.is_active_user())
with check (public.is_active_user());

create or replace function public.guard_patient_identity_updates()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.application_users
    where id = (select auth.uid())
      and active
      and role = 'volunteer'
  ) and (
    new.patient_id is distinct from old.patient_id
    or new.name is distinct from old.name
    or new.date_of_birth is distinct from old.date_of_birth
    or new.gender is distinct from old.gender
  ) then
    raise exception 'Protected identity fields require System Lead approval';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_patient_identity_updates on public.patients;
create trigger guard_patient_identity_updates
before update on public.patients
for each row execute function public.guard_patient_identity_updates();
