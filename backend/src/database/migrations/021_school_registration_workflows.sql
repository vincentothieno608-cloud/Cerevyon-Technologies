alter table public.schools
  add column if not exists registration_number text,
  add column if not exists school_type text,
  add column if not exists location text,
  add column if not exists plan text not null default 'Standard',
  add column if not exists status text not null default 'Active';

alter table public.schools alter column owner_id drop not null;

create unique index if not exists schools_code_unique_idx
  on public.schools (upper(code))
  where code is not null;
create unique index if not exists schools_registration_number_unique_idx
  on public.schools (lower(btrim(registration_number)))
  where registration_number is not null;

alter table public.user_profiles
  add column if not exists phone text;

alter table public.user_profiles
  drop constraint if exists user_profiles_role_check;

alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('student', 'teacher', 'parent', 'admin', 'school_admin'));

create table if not exists public.school_admin_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  invited_email text not null,
  invited_name text not null,
  invited_by uuid references auth.users(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'failed')),
  created_at timestamptz not null default now(),
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz
);

create unique index if not exists school_admin_invites_pending_email_idx
  on public.school_admin_invitations (school_id, lower(invited_email))
  where status = 'pending';

create table if not exists public.school_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  role text not null check (role in ('teacher', 'parent', 'school_admin')),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, school_id)
);

create table if not exists public.school_join_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, school_id)
);

create table if not exists public.parent_link_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, student_id)
);

create table if not exists public.parent_user_accounts (
  user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  parent_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, school_id, parent_id),
  foreign key (parent_id, school_id)
    references public.parents(id, school_id) on delete cascade
);

create table if not exists public.registration_search_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now()
);

create index if not exists school_join_requests_school_status_idx
  on public.school_join_requests (school_id, status);
create index if not exists parent_link_requests_school_status_idx
  on public.parent_link_requests (school_id, status);
create index if not exists school_memberships_school_role_status_idx
  on public.school_memberships (school_id, role, status);
create index if not exists registration_search_attempts_user_time_idx
  on public.registration_search_attempts (user_id, attempted_at desc);

alter table public.school_admin_invitations enable row level security;
alter table public.school_memberships enable row level security;
alter table public.school_join_requests enable row level security;
alter table public.parent_link_requests enable row level security;
alter table public.registration_search_attempts enable row level security;
alter table public.parent_user_accounts enable row level security;

revoke all on public.school_admin_invitations from anon, authenticated;
revoke all on public.school_memberships from anon, authenticated;
revoke all on public.school_join_requests from anon, authenticated;
revoke all on public.parent_link_requests from anon, authenticated;
revoke all on public.registration_search_attempts from anon, authenticated;
revoke all on public.parent_user_accounts from anon, authenticated;

grant select on public.school_memberships to authenticated;
grant select on public.school_join_requests to authenticated;
grant select on public.parent_link_requests to authenticated;
grant select on public.parent_user_accounts to authenticated;

drop policy if exists "Users can read their own school memberships" on public.school_memberships;
create policy "Users can read their own school memberships"
  on public.school_memberships for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read their own school join requests" on public.school_join_requests;
create policy "Users can read their own school join requests"
  on public.school_join_requests for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read their own parent link requests" on public.parent_link_requests;
create policy "Users can read their own parent link requests"
  on public.parent_link_requests for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read their own parent account links" on public.parent_user_accounts;
create policy "Users can read their own parent account links"
  on public.parent_user_accounts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Parents can read their linked account records" on public.parents;
create policy "Parents can read their linked account records"
  on public.parents for select to authenticated
  using (exists (
    select 1 from public.parent_user_accounts a
    where a.parent_id = parents.id
      and a.school_id = parents.school_id
      and a.user_id = (select auth.uid())
  ));

drop policy if exists "Parents can read their student links" on public.student_parents;
create policy "Parents can read their student links"
  on public.student_parents for select to authenticated
  using (exists (
    select 1 from public.parent_user_accounts a
    where a.parent_id = student_parents.parent_id
      and a.school_id = student_parents.school_id
      and a.user_id = (select auth.uid())
  ));

drop policy if exists "Parents can read linked students" on public.students;
create policy "Parents can read linked students"
  on public.students for select to authenticated
  using (exists (
    select 1 from public.student_parents sp
    join public.parent_user_accounts a
      on a.parent_id = sp.parent_id and a.school_id = sp.school_id
    where sp.student_id = students.id
      and sp.school_id = students.school_id
      and a.user_id = (select auth.uid())
  ));

drop policy if exists "Parents can read linked student classes" on public.classes;
create policy "Parents can read linked student classes"
  on public.classes for select to authenticated
  using (exists (
    select 1 from public.students st
    where st.school_id = classes.school_id
      and st.class_id = classes.id
  ));

drop policy if exists "Parents can read linked student streams" on public.streams;
create policy "Parents can read linked student streams"
  on public.streams for select to authenticated
  using (exists (
    select 1 from public.students st
    where st.school_id = streams.school_id
      and st.stream_id = streams.id
  ));

drop policy if exists "Parents can read linked student results" on public.results;
create policy "Parents can read linked student results"
  on public.results for select to authenticated
  using (exists (
    select 1 from public.students st
    join public.student_parents sp
      on sp.student_id = st.id and sp.school_id = st.school_id
    join public.parent_user_accounts a
      on a.parent_id = sp.parent_id and a.school_id = sp.school_id
    where st.school_id = results.school_id
      and lower(btrim(st.adm_no)) = lower(btrim(results.adm_no))
      and a.user_id = (select auth.uid())
      and results.status = 'Final'
  ));

create or replace function public.normalize_registration_phone(p_phone text)
returns text
language sql
immutable
set search_path = ''
as $$
  with digits as (
    select regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') as value
  )
  select case
    when length(value) = 10 and left(value, 1) = '0' then '254' || substr(value, 2)
    when length(value) = 9 then '254' || value
    else value
  end
  from digits;
$$;

create or replace function public.check_registration_search_limit()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_attempts integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.' using errcode = '42501';
  end if;
  select count(*) into recent_attempts
    from public.registration_search_attempts
    where user_id = auth.uid()
      and attempted_at > now() - interval '1 hour';
  if recent_attempts >= 20 then
    raise exception 'Too many student searches. Please try again later.';
  end if;
  insert into public.registration_search_attempts (user_id) values (auth.uid());
end;
$$;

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
  invitation record;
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
  profile_phone := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');

  select id, school_id, invited_name
    into invitation
    from public.school_admin_invitations
    where lower(invited_email) = lower(new.email)
      and status = 'pending'
    order by created_at desc
    limit 1
    for update;

  if found then
    profile_role := 'school_admin';
    display_name := coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(invitation.invited_name), ''),
      display_name
    );
    update public.school_admin_invitations
      set status = 'accepted', accepted_by = new.id, accepted_at = now()
      where id = invitation.id;
    update public.schools
      set owner_id = new.id,
          admin_name = display_name,
          admin_email = lower(new.email)
      where id = invitation.school_id;
    insert into public.school_memberships (user_id, school_id, role, status)
      values (new.id, invitation.school_id, 'school_admin', 'approved')
      on conflict (user_id, school_id) do update
        set role = excluded.role, status = excluded.status, updated_at = now();
  else
    profile_role := case
      when legacy_role in ('student', 'teacher', 'parent') then legacy_role
      when new.raw_user_meta_data ->> 'role' in ('student', 'teacher', 'parent')
        then new.raw_user_meta_data ->> 'role'
      else 'student'
    end;
  end if;

  insert into public.user_profiles (id, legacy_user_id, email, full_name, role, phone)
    values (new.id, legacy_id, lower(new.email), display_name, profile_role, profile_phone)
    on conflict (id) do update
      set email = excluded.email,
          full_name = excluded.full_name,
          role = case
            when excluded.role = 'school_admin' then excluded.role
            else user_profiles.role
          end,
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

create or replace function public.find_schools_by_phone(p_phone text)
returns table(id uuid, name text, code text, county text, location text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  phone_value text := public.normalize_registration_phone(p_phone);
  profile_role text;
  profile_phone text;
begin
  if auth.uid() is null or phone_value = '' then
    raise exception 'Sign in and provide a phone number.' using errcode = '42501';
  end if;

  select role, phone into profile_role, profile_phone
    from public.user_profiles where user_profiles.id = auth.uid();
  if profile_role not in ('teacher', 'parent') then
    raise exception 'Only teacher and parent accounts can discover a school.' using errcode = '42501';
  end if;
  if public.normalize_registration_phone(profile_phone) <> phone_value then
    raise exception 'Use the phone number registered to your account.' using errcode = '42501';
  end if;

  return query
    select distinct s.id, s.name, s.code, s.county, s.location
    from public.schools s
    where s.status = 'Active'
      and (
        (profile_role = 'teacher' and exists (
          select 1 from public.staff st
          where st.school_id = s.id
            and public.normalize_registration_phone(st.phone) = phone_value
        ))
        or (profile_role = 'parent' and exists (
          select 1 from public.parents p
          where p.school_id = s.id
            and public.normalize_registration_phone(p.phone) = phone_value
        ))
      )
    order by s.name;
end;
$$;

create or replace function public.find_school_by_code(p_code text)
returns table(id uuid, name text, code text, county text, location text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.' using errcode = '42501';
  end if;

  return query
    select s.id, s.name, s.code, s.county, s.location
    from public.schools s
    where upper(btrim(s.code)) = upper(btrim(p_code))
      and s.status = 'Active'
    limit 1;
end;
$$;

create or replace function public.submit_school_join_request(p_school_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_role text;
  result_status text;
begin
  select role into profile_role from public.user_profiles where id = auth.uid();
  if auth.uid() is null or profile_role <> 'teacher' then
    raise exception 'Only signed-in teacher accounts can request school membership.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.schools where id = p_school_id and status = 'Active') then
    raise exception 'The selected school is unavailable.';
  end if;

  insert into public.school_join_requests (user_id, school_id)
    values (auth.uid(), p_school_id)
    on conflict (user_id, school_id) do update
      set status = 'pending', updated_at = now()
      where school_join_requests.status = 'rejected';

  select status into result_status from public.school_join_requests
    where user_id = auth.uid() and school_id = p_school_id;
  return result_status;
end;
$$;

create or replace function public.search_student_for_parent(
  p_school_code text,
  p_admission_number text,
  p_full_name text
)
returns table(full_name text, school_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_role text;
begin
  select role into profile_role from public.user_profiles where id = auth.uid();
  if auth.uid() is null or profile_role <> 'parent' then
    raise exception 'Only signed-in parent accounts can search for a student.' using errcode = '42501';
  end if;
  if nullif(btrim(p_school_code), '') is null
    or nullif(btrim(p_admission_number), '') is null
    or nullif(btrim(p_full_name), '') is null then
    raise exception 'School code, admission number and student name are required.';
  end if;
  perform public.check_registration_search_limit();

  return query
    select st.full_name, s.name
    from public.schools s
    join public.students st on st.school_id = s.id
    where upper(btrim(s.code)) = upper(btrim(p_school_code))
      and s.status = 'Active'
      and lower(btrim(st.adm_no)) = lower(btrim(p_admission_number))
      and lower(btrim(st.full_name)) = lower(btrim(p_full_name))
      and st.status = 'active'
    limit 1;
end;
$$;

create or replace function public.submit_parent_link_request(
  p_school_code text,
  p_admission_number text,
  p_student_name text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_role text;
  matched_student record;
  result_status text;
begin
  select role into profile_role from public.user_profiles where id = auth.uid();
  if auth.uid() is null or profile_role <> 'parent' then
    raise exception 'Only signed-in parent accounts can request a student link.' using errcode = '42501';
  end if;
  perform public.check_registration_search_limit();
  select st.id, s.id as school_id into matched_student
    from public.schools s
    join public.students st on st.school_id = s.id
    where upper(btrim(s.code)) = upper(btrim(p_school_code))
      and s.status = 'Active'
      and lower(btrim(st.adm_no)) = lower(btrim(p_admission_number))
      and lower(btrim(st.full_name)) = lower(btrim(p_student_name))
      and st.status = 'active'
    limit 1;
  if not found then
    raise exception 'No student matched that school code, name and admission number.';
  end if;

  insert into public.parent_link_requests (user_id, school_id, student_id)
    values (auth.uid(), matched_student.school_id, matched_student.id)
    on conflict (user_id, student_id) do update
      set status = 'pending', updated_at = now()
      where parent_link_requests.status = 'rejected';
  select status into result_status from public.parent_link_requests
    where user_id = auth.uid() and student_id = matched_student.id;
  return result_status;
end;
$$;

create or replace function public.get_my_school_registration()
returns table(kind text, school_id uuid, school_name text, status text, student_name text)
language sql
security definer
set search_path = ''
as $$
  select 'teacher'::text, s.id, s.name, r.status, null::text
  from public.school_join_requests r
  join public.schools s on s.id = r.school_id
  where r.user_id = auth.uid()
  union all
  select 'parent'::text, s.id, s.name, r.status, st.full_name
  from public.parent_link_requests r
  join public.schools s on s.id = r.school_id
  join public.students st on st.id = r.student_id
  where r.user_id = auth.uid()
  order by 1, 2;
$$;

create or replace function public.has_pending_school_admin_invitation()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.school_admin_invitations i
    join auth.users u on u.id = auth.uid()
    where lower(i.invited_email) = lower(u.email)
      and i.status = 'pending'
  );
$$;

create or replace function public.get_school_approval_requests()
returns table(
  request_id uuid,
  request_type text,
  school_id uuid,
  school_name text,
  requester_name text,
  requester_email text,
  requester_phone text,
  student_name text,
  admission_number text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.school_memberships
    where user_id = auth.uid() and role = 'school_admin' and status = 'approved'
  ) then
    raise exception 'School Admin access is required.' using errcode = '42501';
  end if;
  return query
    select r.id, 'teacher'::text, s.id, s.name, p.full_name, p.email, p.phone, null::text, null::text
    from public.school_join_requests r
    join public.schools s on s.id = r.school_id
    join public.user_profiles p on p.id = r.user_id
    where r.status = 'pending'
      and exists (select 1 from public.school_memberships m
        where m.user_id = auth.uid() and m.school_id = r.school_id
          and m.role = 'school_admin' and m.status = 'approved')
    union all
    select r.id, 'parent'::text, s.id, s.name, p.full_name, p.email, p.phone,
      st.full_name, st.adm_no
    from public.parent_link_requests r
    join public.schools s on s.id = r.school_id
    join public.students st on st.id = r.student_id
    join public.user_profiles p on p.id = r.user_id
    where r.status = 'pending'
      and exists (select 1 from public.school_memberships m
        where m.user_id = auth.uid() and m.school_id = r.school_id
          and m.role = 'school_admin' and m.status = 'approved');
end;
$$;

create or replace function public.review_school_request(
  p_request_id uuid,
  p_request_type text,
  p_approve boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target record;
  parent_record_id uuid;
  new_status text := case when p_approve then 'approved' else 'rejected' end;
begin
  if p_request_type = 'teacher' then
    select r.user_id, r.school_id into target
      from public.school_join_requests r
      where r.id = p_request_id and r.status = 'pending'
      for update;
  elsif p_request_type = 'parent' then
    select r.user_id, r.school_id, r.student_id into target
      from public.parent_link_requests r
      where r.id = p_request_id and r.status = 'pending'
      for update;
  else
    raise exception 'Invalid request type.';
  end if;
  if not found then
    raise exception 'This request is no longer pending.';
  end if;
  if not exists (
    select 1 from public.school_memberships
    where user_id = auth.uid() and school_id = target.school_id
      and role = 'school_admin' and status = 'approved'
  ) then
    raise exception 'You cannot review requests for this school.' using errcode = '42501';
  end if;

  if p_request_type = 'teacher' then
    update public.school_join_requests
      set status = new_status, updated_at = now()
      where id = p_request_id;
    if p_approve then
      insert into public.school_memberships (user_id, school_id, role, status)
        values (target.user_id, target.school_id, 'teacher', 'approved')
        on conflict (user_id, school_id) do update
          set role = excluded.role, status = excluded.status, updated_at = now();
      insert into public.profiles (id, school_id, role)
        values (target.user_id, target.school_id, 'Teacher')
        on conflict (id) do update
          set school_id = excluded.school_id, role = excluded.role, updated_at = now();
      update public.staff st
        set user_id = target.user_id
        from public.user_profiles p
        where st.school_id = target.school_id
          and p.id = target.user_id
          and public.normalize_registration_phone(st.phone) =
            public.normalize_registration_phone(p.phone);
    end if;
  else
    update public.parent_link_requests
      set status = new_status, updated_at = now()
      where id = p_request_id;
    if p_approve then
      insert into public.school_memberships (user_id, school_id, role, status)
        values (target.user_id, target.school_id, 'parent', 'approved')
        on conflict (user_id, school_id) do update
          set role = excluded.role, status = excluded.status, updated_at = now();
      insert into public.parents (school_id, full_name, phone, relationship)
        select target.school_id, p.full_name, p.phone, 'Guardian'
        from public.user_profiles p
        where p.id = target.user_id and nullif(btrim(p.phone), '') is not null
        on conflict (school_id, phone, full_name) do update
          set status = 'active'
        returning id into parent_record_id;
      if parent_record_id is null then
        select id into parent_record_id from public.parents
          where school_id = target.school_id
            and phone = (select p.phone from public.user_profiles p where p.id = target.user_id)
            and full_name = (select p.full_name from public.user_profiles p where p.id = target.user_id)
          limit 1;
      end if;
      if parent_record_id is null then
        raise exception 'The parent account must have a phone number before approval.';
      end if;
      insert into public.parent_user_accounts (user_id, school_id, parent_id)
        values (target.user_id, target.school_id, parent_record_id)
        on conflict do nothing;
      insert into public.student_parents (school_id, student_id, parent_id)
        values (target.school_id, target.student_id, parent_record_id)
        on conflict (school_id, student_id, parent_id) do nothing;
    end if;
  end if;
  return new_status;
end;
$$;

revoke all on function public.normalize_registration_phone(text) from public, anon, authenticated;
revoke all on function public.check_registration_search_limit() from public, anon, authenticated;
revoke all on function public.find_schools_by_phone(text) from public, anon;
revoke all on function public.find_school_by_code(text) from public, anon;
revoke all on function public.submit_school_join_request(uuid) from public, anon;
revoke all on function public.search_student_for_parent(text, text, text) from public, anon;
revoke all on function public.submit_parent_link_request(text, text, text) from public, anon;
revoke all on function public.get_my_school_registration() from public, anon;
revoke all on function public.has_pending_school_admin_invitation() from public, anon;
revoke all on function public.get_school_approval_requests() from public, anon;
revoke all on function public.review_school_request(uuid, text, boolean) from public, anon;

grant execute on function public.find_schools_by_phone(text) to authenticated;
grant execute on function public.find_school_by_code(text) to authenticated;
grant execute on function public.submit_school_join_request(uuid) to authenticated;
grant execute on function public.search_student_for_parent(text, text, text) to authenticated;
grant execute on function public.submit_parent_link_request(text, text, text) to authenticated;
grant execute on function public.get_my_school_registration() to authenticated;
grant execute on function public.has_pending_school_admin_invitation() to authenticated;
grant execute on function public.get_school_approval_requests() to authenticated;
grant execute on function public.review_school_request(uuid, text, boolean) to authenticated;
