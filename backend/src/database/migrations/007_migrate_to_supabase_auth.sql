alter table public.schools
  drop constraint if exists schools_owner_id_fkey;

alter table public.schools
  alter column owner_id drop default;

alter table public.schools
  add constraint schools_owner_id_fkey
  foreign key (owner_id) references auth.users (id)
  on delete cascade
  not valid;

alter table public.users rename to legacy_users;

alter table public.legacy_users
  drop column if exists password_hash,
  drop column if exists reset_token,
  drop column if exists reset_token_expires;

create table public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  legacy_user_id uuid unique references public.legacy_users (id) on delete set null,
  email text not null,
  full_name text not null,
  phone text,
  role text not null default 'student'
    check (role in ('student', 'teacher', 'parent', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index user_profiles_email_lower_idx
  on public.user_profiles (lower(email));

alter table public.user_profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = id);

grant select on public.user_profiles to authenticated;
revoke all on public.user_profiles from anon;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  legacy_id uuid;
  legacy_name text;
  legacy_role text;
  display_name text;
  profile_role text;
  profile_phone text;
begin
  if new.email is null or new.email_confirmed_at is null then
    return new;
  end if;

  select id, full_name, role
    into legacy_id, legacy_name, legacy_role
    from public.legacy_users
    where lower(email) = lower(new.email)
    limit 1;

  display_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(legacy_name), ''),
    split_part(new.email, '@', 1)
  );
  profile_role := case
    when legacy_role in ('student', 'teacher', 'parent') then legacy_role
    when new.raw_user_meta_data ->> 'role' in ('student', 'teacher', 'parent')
      then new.raw_user_meta_data ->> 'role'
    else 'student'
  end;
  profile_phone := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');

  insert into public.user_profiles (id, legacy_user_id, email, full_name, phone, role)
    values (new.id, legacy_id, lower(new.email), display_name, profile_phone, profile_role)
    on conflict (id) do update
      set email = excluded.email,
          full_name = excluded.full_name,
          phone = coalesce(excluded.phone, user_profiles.phone),
          legacy_user_id = coalesce(user_profiles.legacy_user_id, excluded.legacy_user_id);

  if legacy_id is not null then
    update public.schools
      set owner_id = new.id
      where owner_id = legacy_id;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_profile_created on auth.users;
create trigger on_auth_user_profile_created
  after insert or update of email, email_confirmed_at, raw_user_meta_data
  on auth.users
  for each row execute function public.handle_new_auth_user();

insert into public.user_profiles (id, legacy_user_id, email, full_name, phone, role)
  select
    auth_user.id,
    legacy_user.id,
    lower(auth_user.email),
    coalesce(
      nullif(btrim(auth_user.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(legacy_user.full_name), ''),
      split_part(auth_user.email, '@', 1)
    ),
    nullif(btrim(auth_user.raw_user_meta_data ->> 'phone'), ''),
    case
      when legacy_user.role in ('student', 'teacher', 'parent') then legacy_user.role
      when auth_user.raw_user_meta_data ->> 'role' in ('student', 'teacher', 'parent')
        then auth_user.raw_user_meta_data ->> 'role'
      else 'student'
    end
  from auth.users as auth_user
  left join public.legacy_users as legacy_user
    on lower(legacy_user.email) = lower(auth_user.email)
  where auth_user.email is not null
    and auth_user.email_confirmed_at is not null
  on conflict (id) do nothing;

update public.schools as school
  set owner_id = auth_user.id
  from auth.users as auth_user
  join public.legacy_users as legacy_user
    on lower(legacy_user.email) = lower(auth_user.email)
  where school.owner_id = legacy_user.id
    and auth_user.email_confirmed_at is not null;
