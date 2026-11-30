-- Admin dashboard: role checks and read-only access to operational data.
-- The admin role must be assigned from a trusted Supabase server/dashboard operation.

create or replace function public.is_madamove_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles as p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$function$;

revoke all on function public.is_madamove_admin() from public, anon;
grant execute on function public.is_madamove_admin() to authenticated;

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is not null
     and auth.role() is distinct from 'service_role'
     and new.role is distinct from old.role then
    raise exception 'Profile role changes require a trusted administrator operation'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

drop trigger if exists prevent_profile_role_escalation on public.profiles;
create trigger prevent_profile_role_escalation
  before update of role on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

drop policy if exists ride_requests_select_admin on public.ride_requests;
create policy ride_requests_select_admin
  on public.ride_requests
  for select
  to authenticated
  using (public.is_madamove_admin());

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
  on public.profiles
  for select
  to authenticated
  using (public.is_madamove_admin());
