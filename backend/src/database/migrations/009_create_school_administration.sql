do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'school_name'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'name'
  ) then
    alter table public.schools rename column school_name to name;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'phone_number'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'phone'
  ) then
    alter table public.schools rename column phone_number to phone;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'registration_number'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'code'
  ) then
    alter table public.schools rename column registration_number to code;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'logo_url'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'schools' and column_name = 'badge_url'
  ) then
    alter table public.schools rename column logo_url to badge_url;
  end if;
end;
$$;

alter table public.schools
  add column if not exists owner_id uuid,
  add column if not exists name text,
  add column if not exists phone text,
  add column if not exists code text,
  add column if not exists county text,
  add column if not exists motto text,
  add column if not exists badge_url text;

update public.schools as school
set owner_id = auth_user.id
from auth.users as auth_user
where school.owner_id is null
  and lower(school.email) = lower(auth_user.email);

alter table public.schools
  drop constraint if exists schools_owner_id_fkey;

alter table public.schools
  add constraint schools_owner_id_fkey
  foreign key (owner_id) references auth.users (id)
  on delete cascade
  not valid;

create index if not exists schools_owner_id_idx on public.schools (owner_id);
alter table public.schools enable row level security;
grant select, insert, update, delete on public.schools to authenticated;
revoke all on public.schools from anon;

drop policy if exists "Users can read their own schools" on public.schools;
create policy "Users can read their own schools"
  on public.schools for select
  to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can create their own schools" on public.schools;
create policy "Users can create their own schools"
  on public.schools for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can update their own schools" on public.schools;
create policy "Users can update their own schools"
  on public.schools for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can delete their own schools" on public.schools;
create policy "Users can delete their own schools"
  on public.schools for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

alter table public.schools
  alter column owner_id drop default;

create table if not exists public.school_administration (
  school_id uuid primary key references public.schools (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  version bigint not null default 1 check (version > 0),
  updated_by uuid not null references auth.users (id) on delete restrict,
  updated_at timestamptz not null default now(),
  constraint school_administration_state_is_object check (jsonb_typeof(state) = 'object')
);

alter table public.school_administration enable row level security;
grant select, insert, update on public.school_administration to authenticated;
revoke all on public.school_administration from anon;

drop policy if exists "School owners can read administration state" on public.school_administration;
create policy "School owners can read administration state"
  on public.school_administration for select
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = school_administration.school_id
      and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "School owners can create administration state" on public.school_administration;
create policy "School owners can create administration state"
  on public.school_administration for insert
  to authenticated
  with check (
    updated_by = (select auth.uid())
    and exists (
      select 1 from public.schools
      where public.schools.id = school_administration.school_id
        and public.schools.owner_id = (select auth.uid())
    )
  );

drop policy if exists "School owners can update administration state" on public.school_administration;
create policy "School owners can update administration state"
  on public.school_administration for update
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = school_administration.school_id
      and public.schools.owner_id = (select auth.uid())
  ))
  with check (
    updated_by = (select auth.uid())
    and exists (
      select 1 from public.schools
      where public.schools.id = school_administration.school_id
        and public.schools.owner_id = (select auth.uid())
    )
  );

create or replace function public.save_school_administration(
  p_school_id uuid,
  p_state jsonb,
  p_expected_version bigint
)
returns table(saved_state jsonb, saved_version bigint)
language plpgsql
set search_path = ''
as $$
declare
  current_version bigint;
  new_version bigint;
begin
  if auth.uid() is null or not exists (
    select 1 from public.schools
    where id = p_school_id and owner_id = auth.uid()
  ) then
    raise exception 'School not found or access denied' using errcode = '42501';
  end if;

  if jsonb_typeof(p_state) <> 'object'
    or jsonb_typeof(p_state -> 'school') <> 'object' then
    raise exception 'Administration state is invalid' using errcode = '22023';
  end if;

  select version into current_version
  from public.school_administration
  where school_id = p_school_id
  for update;

  if not found then
    if p_expected_version <> 0 then
      raise exception 'Administration data changed. Reload and try again.'
        using errcode = '40001';
    end if;

    insert into public.school_administration (school_id, state, version, updated_by)
    values (p_school_id, p_state, 1, auth.uid());
    new_version := 1;
  else
    if current_version <> p_expected_version then
      raise exception 'Administration data changed. Reload and try again.'
        using errcode = '40001';
    end if;

    new_version := current_version + 1;
    update public.school_administration
    set state = p_state,
        version = new_version,
        updated_by = auth.uid(),
        updated_at = now()
    where school_id = p_school_id;
  end if;

  update public.schools
  set name = nullif(btrim(p_state #>> '{school,School name}'), ''),
      code = nullif(btrim(p_state #>> '{school,School code}'), ''),
      county = nullif(btrim(p_state #>> '{school,County}'), ''),
      motto = nullif(btrim(p_state #>> '{school,Motto}'), ''),
      phone = nullif(btrim(p_state #>> '{school,Phone}'), ''),
      email = nullif(btrim(p_state #>> '{school,Email}'), ''),
      address = nullif(btrim(p_state #>> '{school,Address}'), ''),
      badge_url = nullif(p_state #>> '{school,Badge}', '')
  where id = p_school_id and owner_id = auth.uid();

  return query
    select p_state, new_version;
end;
$$;

revoke all on function public.save_school_administration(uuid, jsonb, bigint)
  from public, anon;
grant execute on function public.save_school_administration(uuid, jsonb, bigint)
  to authenticated;
