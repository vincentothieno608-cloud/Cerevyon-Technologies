create table if not exists public.company_bootstrap_state (
  singleton boolean primary key default true check (singleton),
  registered_count integer not null default 0 check (registered_count between 0 and 1)
);

insert into public.company_bootstrap_state (singleton, registered_count)
values (
  true,
  (select least(1, count(*)::integer) from public.company_staff where role = 'Super Admin')
)
on conflict (singleton) do nothing;

alter table public.company_bootstrap_state
  drop constraint if exists company_bootstrap_state_registered_count_check;
update public.company_bootstrap_state
set registered_count = least(1, registered_count)
where singleton = true;
alter table public.company_bootstrap_state
  add constraint company_bootstrap_state_registered_count_check check (registered_count between 0 and 1);

alter table public.company_bootstrap_state enable row level security;
revoke all on table public.company_bootstrap_state from public, anon, authenticated;
grant select, insert, update on table public.company_bootstrap_state to service_role;

create or replace function public.reserve_company_bootstrap_slot(p_name text, p_email text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_count integer;
begin
  select registered_count into current_count
  from public.company_bootstrap_state
  where singleton = true
  for update;

  if current_count >= 1 then
    raise exception 'Initial owner enrollment is closed.';
  end if;

  if exists (
    select 1 from public.company_staff
    where lower(email) = lower(trim(p_email))
  ) then
    raise exception 'This email already has a company staff account.';
  end if;

  insert into public.company_staff (name, email, role, status)
  values (trim(p_name), lower(trim(p_email)), 'Super Admin', 'Invited');

  update public.company_bootstrap_state
  set registered_count = registered_count + 1
  where singleton = true
  returning registered_count into current_count;

  return current_count;
end;
$$;

revoke all on function public.reserve_company_bootstrap_slot(text, text) from public, anon, authenticated;
grant execute on function public.reserve_company_bootstrap_slot(text, text) to service_role;
