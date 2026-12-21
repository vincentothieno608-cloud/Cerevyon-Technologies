-- ============================================================================
-- 027_communication_phase1.sql
-- In-app communication system, Phase 1 (see COMMUNICATION_PLAN.md)
--
-- Adds: multi-audience announcements, scheduling, read receipts,
-- attachments (generic + personalized), device tokens (for Phase 3 FCM),
-- helper functions, RLS for parents/staff, storage bucket, realtime.
--
-- Safe to re-run (idempotent where possible).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. announcements: new columns
-- ----------------------------------------------------------------------------
alter table public.announcements
  add column if not exists audiences text[] not null default '{}',
  add column if not exists class_ids uuid[] not null default '{}',
  add column if not exists scheduled_for timestamptz,
  add column if not exists published_at timestamptz;

-- Backfill audiences from the legacy single-audience column.
update public.announcements
set audiences = case audience
  when 'All Parents'        then array['parents']
  when 'Parents of a Grade' then array['parents']
  when 'Parents of a Class' then array['parents']
  when 'Individual Parents' then array['parents']
  when 'All Teachers'       then array['teachers']
  when 'Selected Staff'     then array['non_teaching']
  else '{}'::text[]
end
where audiences = '{}'::text[];

-- Backfill class targeting from the legacy class_id column.
update public.announcements
set class_ids = array[class_id]
where class_id is not null and class_ids = '{}'::uuid[];

-- ----------------------------------------------------------------------------
-- 2. announcements: status + audiences constraints
--    'Opened in WhatsApp' is kept so the legacy WhatsApp flow keeps working.
-- ----------------------------------------------------------------------------
do $$
declare c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.announcements'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.announcements drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.announcements
  add constraint announcements_status_check
  check (status in ('Draft', 'Scheduled', 'Published', 'Archived', 'Opened in WhatsApp'));

alter table public.announcements
  drop constraint if exists announcements_audiences_check;
alter table public.announcements
  add constraint announcements_audiences_check
  check (audiences <@ array['parents', 'teachers', 'non_teaching', 'board']::text[]);

-- ----------------------------------------------------------------------------
-- 3. announcement_recipients: read receipts + audience tag
-- ----------------------------------------------------------------------------
alter table public.announcement_recipients
  add column if not exists seen_at timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists audience text;

-- ----------------------------------------------------------------------------
-- 4. announcement_attachments (student_id NULL = generic file for everyone)
-- ----------------------------------------------------------------------------
create table if not exists public.announcement_attachments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  announcement_id uuid not null,
  student_id uuid references public.students(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  file_size bigint,
  mime_type text,
  uploaded_by uuid,
  created_at timestamptz not null default now(),
  foreign key (announcement_id, school_id)
    references public.announcements(id, school_id) on delete cascade
);

create index if not exists announcement_attachments_announcement_idx
  on public.announcement_attachments(announcement_id);
create index if not exists announcement_attachments_student_idx
  on public.announcement_attachments(student_id);

alter table public.announcement_attachments enable row level security;
grant select, insert, update, delete on public.announcement_attachments to authenticated;
revoke all on public.announcement_attachments from anon;

drop policy if exists announcement_attachments_admin_manage on public.announcement_attachments;
create policy announcement_attachments_admin_manage
  on public.announcement_attachments for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

-- ----------------------------------------------------------------------------
-- 5. device_tokens (populated in Phase 3 with FCM; table ready now)
-- ----------------------------------------------------------------------------
create table if not exists public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete cascade,
  token text not null,
  platform text not null default 'web',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, token)
);

alter table public.device_tokens enable row level security;
grant select, insert, update, delete on public.device_tokens to authenticated;
revoke all on public.device_tokens from anon;

drop policy if exists device_tokens_own_manage on public.device_tokens;
create policy device_tokens_own_manage
  on public.device_tokens for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists device_tokens_admin_read on public.device_tokens;
create policy device_tokens_admin_read
  on public.device_tokens for select to authenticated
  using (public.is_school_admin(school_id));

-- ----------------------------------------------------------------------------
-- 6. Helper functions
-- ----------------------------------------------------------------------------
create or replace function public.safe_uuid(p_value text)
returns uuid
language plpgsql
immutable
as $$
begin
  return p_value::uuid;
exception
  when others then
    return null;
end;
$$;

create or replace function public.my_parent_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.parent_id
  from public.parent_user_accounts a
  where a.user_id = auth.uid();
$$;

create or replace function public.my_staff_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id
  from public.staff s
  where s.user_id = auth.uid();
$$;

create or replace function public.my_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select sp.student_id
  from public.student_parents sp
  where sp.parent_id in (select public.my_parent_ids());
$$;

-- An announcement is "live" when Published, or Scheduled with a time that has
-- passed. Admins always see everything for their school.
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
          )
      )
    );
$$;

-- ----------------------------------------------------------------------------
-- 7. RLS: announcements — members read only what is live and addressed to them
-- ----------------------------------------------------------------------------
drop policy if exists announcement_members_read_visible on public.announcements;
create policy announcement_members_read_visible
  on public.announcements for select to authenticated
  using (public.can_view_announcement(id, school_id));

-- ----------------------------------------------------------------------------
-- 8. RLS: announcement_recipients — members read their own rows + mark seen
-- ----------------------------------------------------------------------------
drop policy if exists announcement_recipients_member_read on public.announcement_recipients;
create policy announcement_recipients_member_read
  on public.announcement_recipients for select to authenticated
  using (
    parent_id in (select public.my_parent_ids())
    or staff_id in (select public.my_staff_ids())
  );

drop policy if exists announcement_recipients_mark_seen on public.announcement_recipients;
create policy announcement_recipients_mark_seen
  on public.announcement_recipients for update to authenticated
  using (
    parent_id in (select public.my_parent_ids())
    or staff_id in (select public.my_staff_ids())
  )
  with check (
    parent_id in (select public.my_parent_ids())
    or staff_id in (select public.my_staff_ids())
  );

-- ----------------------------------------------------------------------------
-- 9. RLS: announcement_attachments — recipients read generic + own children's
-- ----------------------------------------------------------------------------
drop policy if exists announcement_attachments_member_read on public.announcement_attachments;
create policy announcement_attachments_member_read
  on public.announcement_attachments for select to authenticated
  using (
    (student_id is null or student_id in (select public.my_student_ids()))
    and public.can_view_announcement(announcement_id, school_id)
  );

-- ----------------------------------------------------------------------------
-- 10. Storage: private bucket for announcement files
--     Path convention: {school_id}/{announcement_id}/{filename}
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'announcement-files',
  'announcement-files',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists announcement_files_admin_write on storage.objects;
create policy announcement_files_admin_write
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'announcement-files'
    and public.is_school_admin(public.safe_uuid(split_part(name, '/', 1)))
  );

drop policy if exists announcement_files_admin_delete on storage.objects;
create policy announcement_files_admin_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'announcement-files'
    and public.is_school_admin(public.safe_uuid(split_part(name, '/', 1)))
  );

drop policy if exists announcement_files_member_read on storage.objects;
create policy announcement_files_member_read
  on storage.objects for select to authenticated
  using (
    bucket_id = 'announcement-files'
    and exists (
      select 1
      from public.announcement_attachments aa
      where aa.file_path = storage.objects.name
        and (aa.student_id is null or aa.student_id in (select public.my_student_ids()))
        and public.can_view_announcement(aa.announcement_id, aa.school_id)
    )
  );

-- ----------------------------------------------------------------------------
-- 11. Coverage indicator: how many parents of a school have app accounts
-- ----------------------------------------------------------------------------
create or replace function public.parent_coverage(p_school_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_school_admin(p_school_id) then
    raise exception 'Not authorized';
  end if;
  return jsonb_build_object(
    'total', (select count(*) from public.parents where school_id = p_school_id),
    'with_app', (
      select count(distinct pa.parent_id)
      from public.parent_user_accounts pa
      where pa.school_id = p_school_id
    )
  );
end;
$$;

revoke all on function public.parent_coverage(uuid) from anon;
grant execute on function public.parent_coverage(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 12. Realtime: push announcement changes to open dashboards
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcements'
    ) then
      alter publication supabase_realtime add table public.announcements;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcement_recipients'
    ) then
      alter publication supabase_realtime add table public.announcement_recipients;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcement_attachments'
    ) then
      alter publication supabase_realtime add table public.announcement_attachments;
    end if;
  end if;
end $$;