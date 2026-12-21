-- ============================================================================
-- 028_board_and_non_teaching_portals.sql
-- In-app communication system, Phase 2 (see COMMUNICATION_PLAN.md)
--
-- Adds: board_members + board_documents (Board Portal v1), staff category
-- (teaching / non-teaching) with a registration RPC, portal-role resolution
-- on login (email pre-registration match), recipient support for board
-- members, and the RLS that protects all of it.
--
-- Safe to re-run (idempotent where possible).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper: current user's email (auth.users is not readable by policies)
-- ----------------------------------------------------------------------------
create or replace function public.my_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select email from auth.users where id = auth.uid();
$$;

-- ----------------------------------------------------------------------------
-- 2. staff: teaching / non-teaching category
--    Role check is relaxed so non-teaching job titles (Driver, Cook, ...)
--    can be stored; category is the system field.
-- ----------------------------------------------------------------------------
alter table public.staff
  add column if not exists category text not null default 'teaching';

alter table public.staff
  drop constraint if exists staff_category_check;
alter table public.staff
  add constraint staff_category_check
  check (category in ('teaching', 'non-teaching'));

update public.staff
set category = 'non-teaching'
where role in ('Bursar', 'Librarian') and category = 'teaching';

do $$
declare c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.staff'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
      and pg_get_constraintdef(oid) not ilike '%category%'
  loop
    execute format('alter table public.staff drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.staff
  drop constraint if exists staff_role_not_blank;
alter table public.staff
  add constraint staff_role_not_blank
  check (char_length(btrim(role)) > 0);

-- ----------------------------------------------------------------------------
-- 3. board_members — admin pre-registers board members by email
-- ----------------------------------------------------------------------------
create table if not exists public.board_members (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  status text not null default 'active'
    check (status in ('active', 'inactive')),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, school_id)
);

create unique index if not exists board_members_school_email_idx
  on public.board_members (school_id, lower(email));

alter table public.board_members enable row level security;
grant select, insert, update, delete on public.board_members to authenticated;
revoke all on public.board_members from anon;

drop policy if exists board_members_admin_manage on public.board_members;
create policy board_members_admin_manage
  on public.board_members for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists board_members_own_read on public.board_members;
create policy board_members_own_read
  on public.board_members for select to authenticated
  using (
    user_id = auth.uid()
    or lower(email) = lower(public.my_email())
  );

-- ----------------------------------------------------------------------------
-- 4. board_documents — meeting minutes & documents (Board Portal v1)
-- ----------------------------------------------------------------------------
create table if not exists public.board_documents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  title text not null,
  description text,
  file_path text not null,
  file_name text not null,
  file_size bigint,
  mime_type text,
  uploaded_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists board_documents_school_idx
  on public.board_documents(school_id, created_at desc);

alter table public.board_documents enable row level security;
grant select, insert, update, delete on public.board_documents to authenticated;
revoke all on public.board_documents from anon;

drop policy if exists board_documents_admin_manage on public.board_documents;
create policy board_documents_admin_manage
  on public.board_documents for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists board_documents_member_read on public.board_documents;
create policy board_documents_member_read
  on public.board_documents for select to authenticated
  using (exists (
    select 1 from public.board_members bm
    where bm.school_id = board_documents.school_id
      and bm.user_id = auth.uid()
  ));

-- ----------------------------------------------------------------------------
-- 5. Storage: private bucket for board documents
--    Path convention: {school_id}/{filename}
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'board-documents',
  'board-documents',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists board_documents_admin_write on storage.objects;
create policy board_documents_admin_write
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'board-documents'
    and public.is_school_admin(public.safe_uuid(split_part(name, '/', 1)))
  );

drop policy if exists board_documents_admin_delete on storage.objects;
create policy board_documents_admin_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'board-documents'
    and public.is_school_admin(public.safe_uuid(split_part(name, '/', 1)))
  );

drop policy if exists board_documents_member_read on storage.objects;
create policy board_documents_member_read
  on storage.objects for select to authenticated
  using (
    bucket_id = 'board-documents'
    and exists (
      select 1 from public.board_members bm
      where bm.school_id = public.safe_uuid(split_part(name, '/', 1))
        and bm.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 6. announcement_recipients: board members as a recipient type
-- ----------------------------------------------------------------------------
alter table public.announcement_recipients
  add column if not exists board_member_id uuid;

alter table public.announcement_recipients
  drop constraint if exists announcement_recipients_board_member_fkey;
alter table public.announcement_recipients
  add constraint announcement_recipients_board_member_fkey
  foreign key (board_member_id, school_id)
  references public.board_members(id, school_id) on delete cascade;

-- Phone becomes optional (board members may only have an email).
alter table public.announcement_recipients
  alter column phone drop not null;

create or replace function public.my_board_member_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select bm.id
  from public.board_members bm
  where bm.user_id = auth.uid();
$$;

-- Recipients policies from Phase 1 must also cover board members.
drop policy if exists announcement_recipients_member_read on public.announcement_recipients;
create policy announcement_recipients_member_read
  on public.announcement_recipients for select to authenticated
  using (
    parent_id in (select public.my_parent_ids())
    or staff_id in (select public.my_staff_ids())
    or board_member_id in (select public.my_board_member_ids())
  );

drop policy if exists announcement_recipients_mark_seen on public.announcement_recipients;
create policy announcement_recipients_mark_seen
  on public.announcement_recipients for update to authenticated
  using (
    parent_id in (select public.my_parent_ids())
    or staff_id in (select public.my_staff_ids())
    or board_member_id in (select public.my_board_member_ids())
  )
  with check (
    parent_id in (select public.my_parent_ids())
    or staff_id in (select public.my_staff_ids())
    or board_member_id in (select public.my_board_member_ids())
  );

-- Replaced to include board members (same liveness rules as Phase 1).
create or replace function public.can_view_announcement(p_announcement_id uuid, p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_school_admin(p_school_id)
    or (
      exists (
        select 1
        from public.announcements a
        where a.id = p_announcement_id
          and a.school_id = p_school_id
          and (
            a.status = 'Published'
            or (a.status = 'Scheduled' and a.scheduled_for is not null and a.scheduled_for <= now())
          )
      )
      and exists (
        select 1
        from public.announcement_recipients r
        where r.announcement_id = p_announcement_id
          and r.school_id = p_school_id
          and (
            r.parent_id in (select public.my_parent_ids())
            or r.staff_id in (select public.my_staff_ids())
            or r.board_member_id in (select public.my_board_member_ids())
          )
      )
    );
$$;

-- ----------------------------------------------------------------------------
-- 7. RLS: staff read own row (non-teaching portal needs its record)
-- ----------------------------------------------------------------------------
drop policy if exists staff_read_own_record on public.staff;
create policy staff_read_own_record
  on public.staff for select to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 8. RLS: staff_duties — staff read duties addressed to them (by name)
--    staff_duties.person_name is free text; matched against the staff record
--    linked to the signed-in user.
-- ----------------------------------------------------------------------------
drop policy if exists staff_duties_own_read on public.staff_duties;
create policy staff_duties_own_read
  on public.staff_duties for select to authenticated
  using (exists (
    select 1
    from public.staff s
    where s.user_id = auth.uid()
      and s.school_id = staff_duties.school_id
      and lower(btrim(s.full_name)) = lower(btrim(staff_duties.person_name))
  ));

-- ----------------------------------------------------------------------------
-- 9. user_profiles: new portal roles
-- ----------------------------------------------------------------------------
alter table public.user_profiles
  drop constraint if exists user_profiles_role_check;
alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('student', 'teacher', 'parent', 'admin', 'school_admin', 'board_member', 'non_teaching'));

-- ----------------------------------------------------------------------------
-- 10. register_non_teaching_staff — admin-side registration
--     Mirrors register_staff: generates ECS/STAFF/NNN ids from counters.
-- ----------------------------------------------------------------------------
create or replace function public.register_non_teaching_staff(
  p_full_name text,
  p_phone text,
  p_email text,
  p_job_title text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid := public.my_school_id();
  v_seq int;
  v_staff_id text;
  v_id uuid;
begin
  if v_school is null then
    raise exception 'No school attached';
  end if;
  if p_full_name is null or btrim(p_full_name) = '' then
    raise exception 'Full name is required';
  end if;
  if p_job_title is null or btrim(p_job_title) = '' then
    raise exception 'Job title / area of work is required';
  end if;

  insert into public.counters (school_id, last_staff_seq)
  values (v_school, 1)
  on conflict (school_id) do update
    set last_staff_seq = public.counters.last_staff_seq + 1
  returning last_staff_seq into v_seq;
  v_staff_id := 'ECS/STAFF/' || lpad(v_seq::text, 3, '0');

  insert into public.staff (
    school_id, staff_id, full_name, role, phone, email, category
  )
  values (
    v_school, v_staff_id, btrim(p_full_name), btrim(p_job_title),
    nullif(btrim(p_phone), ''), nullif(btrim(p_email), ''), 'non-teaching'
  )
  returning id into v_id;

  insert into public.activity_log (school_id, user_id, action, detail)
  values (v_school, auth.uid(), 'Non-teaching staff registered',
          btrim(p_full_name) || ' - ' || v_staff_id);

  return jsonb_build_object('id', v_id, 'staff_id', v_staff_id);
end;
$$;

revoke all on function public.register_non_teaching_staff(text,text,text,text) from public, anon;
grant execute on function public.register_non_teaching_staff(text,text,text,text) to authenticated;

-- ----------------------------------------------------------------------------
-- 11. resolve_portal_access — run at login
--     Matches the signed-in email against pre-registered board members and
--     non-teaching staff. On match: links user_id and sets the portal role.
--     Established accounts (school admins, verified parents/teachers with
--     real links) are never downgraded.
--     Returns 'board_member' | 'non_teaching' | null.
-- ----------------------------------------------------------------------------
create or replace function public.resolve_portal_access()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_board public.board_members%rowtype;
  v_staff public.staff%rowtype;
  v_role text;
  v_established boolean := false;
begin
  if v_user is null then
    return null;
  end if;
  v_email := lower(public.my_email());
  if v_email is null then
    return null;
  end if;

  select role into v_role from public.user_profiles where id = v_user;

  v_established := coalesce(v_role, '') in ('school_admin', 'admin', 'Major Admin', 'Principal', 'Deputy')
    or (v_role = 'parent' and exists (
      select 1 from public.parent_user_accounts a where a.user_id = v_user
    ))
    or (v_role = 'teacher' and exists (
      select 1 from public.staff s where s.user_id = v_user
    ))
    or exists (
      select 1 from public.schools s where s.owner_id = v_user
    )
    or exists (
      select 1 from public.school_memberships m
      where m.user_id = v_user and m.role = 'school_admin' and m.status = 'approved'
    );

  -- Board members first (per the agreed flow).
  select * into v_board
  from public.board_members bm
  where lower(bm.email) = v_email and bm.status = 'active'
  limit 1;
  if found then
    update public.board_members
    set user_id = v_user
    where id = v_board.id and user_id is null;

    if not v_established then
      insert into public.user_profiles (id, email, full_name, role)
      values (v_user, v_email, v_board.full_name, 'board_member')
      on conflict (id) do update
        set role = 'board_member',
            full_name = coalesce(nullif(btrim(user_profiles.full_name), ''), excluded.full_name);
    end if;
    return 'board_member';
  end if;

  -- Non-teaching staff.
  select * into v_staff
  from public.staff s
  where lower(s.email) = v_email and s.status = 'active' and s.category = 'non-teaching'
  limit 1;
  if found then
    update public.staff
    set user_id = v_user
    where id = v_staff.id and user_id is null;

    if not v_established then
      insert into public.user_profiles (id, email, full_name, role)
      values (v_user, v_email, v_staff.full_name, 'non_teaching')
      on conflict (id) do update
        set role = 'non_teaching',
            full_name = coalesce(nullif(btrim(user_profiles.full_name), ''), excluded.full_name);
    end if;
    return 'non_teaching';
  end if;

  return null;
end;
$$;

revoke all on function public.resolve_portal_access() from public, anon;
grant execute on function public.resolve_portal_access() to authenticated;