-- ============================================================================
-- PENDING MIGRATIONS PREVIEW — Cerevyon / SchoolPay
-- Target Supabase project: tzquuikihvcdspmqkewt
-- Generated: 2026-04-14 (autonomous agent review)
--
-- STATUS OF THIS FILE: PREVIEW ONLY — DO NOT RUN WITHOUT OWNER APPROVAL.
--
-- Database findings (verified via PostgREST probes on 2026-04-14):
--   * The live database contains a PROTOTYPE schema whose tables
--     (announcements, students, staff, profiles, school_settings, lessons,
--     books, attendance, transport_routes, timetable) do NOT match the
--     migration files. All are EMPTY (0 rows), except user_profiles (1 row).
--   * Migrations 001, 002+007, 009, 012-016, 019, 020, 022, 023, 024 are
--     already applied (evidence: their tables/buckets/columns exist).
--   * Migrations 003, 004, 005*, 006*, 008, 010, 011, 017, 018, 021, 025,
--     026, 027, 028, 029 are NOT applied. (*005/006 are stale — they target
--     the old `users` table renamed to legacy_users in 007; their effects are
--     already present, so they are excluded.)
--   * 027/028/029 (the communication phases) CANNOT run on the current DB:
--     their prerequisites (announcement_recipients, results, parents,
--     parent_user_accounts, is_school_admin(), etc.) are missing.
--
-- PLAN:
--   STEP 0 (DESTRUCTIVE — REQUIRES EXPLICIT APPROVAL): drop the five empty
--     prototype tables that name-collide with migration 010/011. They contain
--     0 rows. Optional: also drop 5 more empty prototype-only tables.
--   STEP 1: apply the 13 pending migrations below, in order.
--   STEP 2: verification queries at the end + PostgREST schema reload.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- STEP 0a — REQUIRED CLEANUP (destructive; tables verified EMPTY)
-- These name-collide with migration 010 and would be silently skipped by
-- `create table if not exists`, leaving an incompatible hybrid schema.
-- ----------------------------------------------------------------------------
drop table if exists public.announcements;
drop table if exists public.students;
drop table if exists public.staff;
drop table if exists public.profiles;
drop table if exists public.school_settings;

-- ----------------------------------------------------------------------------
-- STEP 0b — OPTIONAL CLEANUP (commented out; empty prototype-only tables with
-- no migration counterpart; they do not block the pending migrations)
-- ----------------------------------------------------------------------------
-- drop table if exists public.lessons;
-- drop table if exists public.books;
-- drop table if exists public.attendance;
-- drop table if exists public.transport_routes;
-- drop table if exists public.timetable;


-- ============================================================================
-- MIGRATION: 003_create_results.sql
-- ============================================================================\n
-- database/migrations/003_create_results.sql
-- CEREVYON TECHNOLOGIES - Results Table
-- Analytics ONLY. Matches YOUR schools table:
-- schools.id uuid PK, schools.owner_id uuid = auth.uid()
-- Run AFTER 001_create_schools.sql + 002_create_users.sql

create table if not exists public.results (
  id bigint generated always as identity primary key,

  -- School - uuid, FK to YOUR schools table
  -- Frontend NEVER sends school_id as dropdown - backend gets it from req.user / schools lookup
  school_id uuid not null references public.schools (id) on delete cascade,
  school_name text,

  -- Term / Class
  academic_year text not null,        -- e.g. '2025 - 2026'
  term text not null,                 -- e.g. 'Term 2 2026'
  class_label text not null,          -- e.g. '10A'
  grade text not null,                -- '10' | '11' | '12'
  stream text,                        -- e.g. '10A'
  assessment_type text,               -- e.g. 'End of Term', 'CAT', 'Mock'

  -- Learner
  student_name text not null,
  adm_no text not null,               -- School-based Adm No, e.g. ECS/2026/001
  pathway text not null,              -- STEM | Social Sciences | Arts & Sports Science

  -- Subject - one row per subject, 10 rows per learner
  -- CBE order: Rows 1-4 Core, Rows 5-7 Electives (per pathway), Rows 8-10 Non-Examined
  subject text not null,              -- e.g. 'English', 'Biology', 'Physical Education (PE)'

  -- Exam: marks 0-100, rubric NULL
  -- Non-Examined: marks NULL, rubric EE/ME/AE/BE
  marks numeric check (marks is null or (marks >= 0 and marks <= 100)),
  rubric text check (rubric is null or rubric in ('Exceeding Expectations', 'Meeting Expectations', 'Approaching Expectations', 'Below Expectations')),

  -- Draft | Final - Final locks editing
  status text not null default 'Draft' check (status in ('Draft', 'Final')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- One row per learner per subject per class/term
  -- MUST match models/analytics/result.model.js onConflict
  unique (school_id, academic_year, term, class_label, adm_no, subject),
  constraint results_academic_year_not_blank check (char_length(btrim(academic_year)) > 0),
  constraint results_term_not_blank check (char_length(btrim(term)) > 0),
  constraint results_class_not_blank check (char_length(btrim(class_label)) > 0),
  constraint results_grade_not_blank check (char_length(btrim(grade)) > 0),
  constraint results_student_name_not_blank check (char_length(btrim(student_name)) > 0),
  constraint results_adm_no_not_blank check (char_length(btrim(adm_no)) > 0),
  constraint results_subject_not_blank check (char_length(btrim(subject)) > 0),
  constraint results_marks_and_rubric check (
    (marks is not null and rubric is null)
    or (marks is null and rubric is not null)
    or (marks is null and rubric is null)
  )
);

create index if not exists idx_results_school_term
  on public.results (school_id, academic_year, term);
create index if not exists idx_results_adm
  on public.results (school_id, adm_no);
create index if not exists idx_results_class
  on public.results (school_id, class_label, academic_year, term);
create index if not exists idx_results_stream
  on public.results (school_id, stream, academic_year, term);

-- Auto-update updated_at
create or replace function public.update_results_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_results_updated_at on public.results;
create trigger trg_results_updated_at
  before update on public.results
  for each row execute function public.update_results_updated_at();

-- RLS - SAME PATTERN AS YOUR schools TABLE
-- User sees only rows where the school belongs to them
alter table public.results enable row level security;

drop policy if exists "Users can read their own school results" on public.results;
create policy "Users can read their own school results"
  on public.results for select
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = public.results.school_id
    and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "Users can create results for their own school" on public.results;
create policy "Users can create results for their own school"
  on public.results for insert
  to authenticated
  with check (exists (
    select 1 from public.schools
    where public.schools.id = public.results.school_id
    and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "Users can update their own school results" on public.results;
create policy "Users can update their own school results"
  on public.results for update
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = public.results.school_id
    and public.schools.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.schools
    where public.schools.id = public.results.school_id
    and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "Users can delete their own school results" on public.results;
create policy "Users can delete their own school results"
  on public.results for delete
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = public.results.school_id
    and public.schools.owner_id = (select auth.uid())
  ));
-- ============================================================================
-- MIGRATION: 004_create_custom_rubrics.sql
-- ============================================================================\n
-- database/migrations/004_create_custom_rubrics.sql
-- CEREVYON TECHNOLOGIES - Custom Rubrics Table
-- Analytics ONLY. CUSTOM ONLY - Default CBE is in utils/cbe.js, never here.
-- Matches YOUR schools table: schools.id uuid, schools.owner_id = auth.uid()

create table if not exists public.custom_rubrics (
  id bigint generated always as identity primary key,

  -- School - uuid, FK to YOUR schools table
  school_id uuid not null references public.schools (id) on delete cascade,

  code text not null,                 -- e.g. 'CUSTOM1', 'DISTINCTION'
  label text not null,                -- e.g. 'Distinction'
  min_marks numeric not null check (min_marks >= 0),
  max_marks numeric not null check (max_marks <= 100),
  points numeric not null,
  comment text,
  is_active boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- One custom rubric per code per school
  -- MUST match models/analytics/customRubric.model.js onConflict: 'school_id,code'
  unique (school_id, code),
  check (min_marks < max_marks),
  constraint custom_rubrics_code_not_blank check (char_length(btrim(code)) > 0),
  constraint custom_rubrics_label_not_blank check (char_length(btrim(label)) > 0)
);

create index if not exists idx_custom_rubrics_school
  on public.custom_rubrics (school_id);
create unique index if not exists idx_custom_rubrics_one_active_per_school
  on public.custom_rubrics (school_id)
  where is_active;

-- Auto-update updated_at
create or replace function public.update_custom_rubrics_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_custom_rubrics_updated_at on public.custom_rubrics;
create trigger trg_custom_rubrics_updated_at
  before update on public.custom_rubrics
  for each row execute function public.update_custom_rubrics_updated_at();

-- RLS - SAME PATTERN AS YOUR schools TABLE
alter table public.custom_rubrics enable row level security;

drop policy if exists "Users can read their own school custom rubrics" on public.custom_rubrics;
create policy "Users can read their own school custom rubrics"
  on public.custom_rubrics for select
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = public.custom_rubrics.school_id
    and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "Users can create custom rubrics for their own school" on public.custom_rubrics;
create policy "Users can create custom rubrics for their own school"
  on public.custom_rubrics for insert
  to authenticated
  with check (exists (
    select 1 from public.schools
    where public.schools.id = public.custom_rubrics.school_id
    and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "Users can update their own school custom rubrics" on public.custom_rubrics;
create policy "Users can update their own school custom rubrics"
  on public.custom_rubrics for update
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = public.custom_rubrics.school_id
    and public.schools.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.schools
    where public.schools.id = public.custom_rubrics.school_id
    and public.schools.owner_id = (select auth.uid())
  ));

drop policy if exists "Users can delete their own school custom rubrics" on public.custom_rubrics;
create policy "Users can delete their own school custom rubrics"
  on public.custom_rubrics for delete
  to authenticated
  using (exists (
    select 1 from public.schools
    where public.schools.id = public.custom_rubrics.school_id
    and public.schools.owner_id = (select auth.uid())
  ));
-- ============================================================================
-- MIGRATION: 008_create_ai_learning.sql
-- ============================================================================\n
-- Backend/src/database/migrations/008_create_ai_learning.sql
-- CEREVYON - AI Learning Tables
-- Supabase ONLY. Run in Supabase SQL Editor AFTER 001-007.
-- NO Analytics student data. NO join to results.

create table if not exists public.ai_uploads (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null,
  subject text not null,
  paper_type text not null default 'Single Question',
  grade text not null default '10',
  pathway text not null default 'STEM',
  question_text text default '',
  file_url text,
  marking_scheme jsonb not null default '{}'::jsonb,
  is_ai_suggestion boolean not null default true,
  teacher_to_approve boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists ai_uploads_school_id_idx on public.ai_uploads (school_id);
create index if not exists ai_uploads_user_id_idx on public.ai_uploads (user_id);

alter table public.ai_uploads enable row level security;

create policy "AI uploads owner read"
  on public.ai_uploads for select
  using (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

create policy "AI uploads owner insert"
  on public.ai_uploads for insert
  with check (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

create policy "AI uploads owner update"
  on public.ai_uploads for update
  using (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

create policy "AI uploads owner delete"
  on public.ai_uploads for delete
  using (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

create table if not exists public.ai_chats (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null,
  message text not null,
  reply text not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_chats_school_id_idx on public.ai_chats (school_id);
create index if not exists ai_chats_user_id_idx on public.ai_chats (user_id);

alter table public.ai_chats enable row level security;

create policy "AI chats owner read"
  on public.ai_chats for select
  using (exists (select 1 from public.schools s where s.id = ai_chats.school_id and s.owner_id = auth.uid()));

create policy "AI chats owner insert"
  on public.ai_chats for insert
  with check (exists (select 1 from public.schools s where s.id = ai_chats.school_id and s.owner_id = auth.uid()));

create policy "AI chats owner delete"
  on public.ai_chats for delete
  using (exists (select 1 from public.schools s where s.id = ai_chats.school_id and s.owner_id = auth.uid()));

create table if not exists public.ai_timetables (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null,
  grade text not null default '10',
  pathway text not null default 'STEM',
  focus text not null default 'Balanced',
  timetable jsonb not null default '{}'::jsonb,
  is_ai_suggestion boolean not null default true,
  teacher_to_approve boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists ai_timetables_school_id_idx on public.ai_timetables (school_id);
create index if not exists ai_timetables_user_id_idx on public.ai_timetables (user_id);

alter table public.ai_timetables enable row level security;

create policy "AI timetables owner read"
  on public.ai_timetables for select
  using (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));

create policy "AI timetables owner insert"
  on public.ai_timetables for insert
  with check (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));

create policy "AI timetables owner update"
  on public.ai_timetables for update
  using (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));

create policy "AI timetables owner delete"
  on public.ai_timetables for delete
  using (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));
-- ============================================================================
-- MIGRATION: 010_create_school_administration_tables.sql
-- ============================================================================\n
-- Administration core tables, row-level security, and RPC functions.
-- This migration assumes migrations 001-009 have already been applied.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  school_id uuid references public.schools (id) on delete cascade,
  role text not null default 'Major Admin'
    check (role in ('Major Admin', 'Principal', 'Deputy', 'Teacher', 'Bursar', 'Librarian')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, id)
);

insert into public.profiles (id, school_id, role)
select
  school.owner_id,
  school.id,
  'Major Admin'
from public.schools as school
where school.owner_id is not null
on conflict (id) do update
  set school_id = excluded.school_id,
      role = case
        when public.profiles.role in ('Major Admin', 'Principal', 'Deputy') then public.profiles.role
        else 'Major Admin'
      end,
      updated_at = now();

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;
revoke all on public.profiles from anon;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create or replace function public.my_school_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select profile.school_id
       from public.profiles as profile
      where profile.id = auth.uid()
      limit 1),
    (select school.id
       from public.schools as school
      where school.owner_id = auth.uid()
      limit 1)
  );
$$;

create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select profile.role
       from public.profiles as profile
      where profile.id = auth.uid()
      limit 1),
    'Major Admin'
  );
$$;

create table if not exists public.school_settings (
  school_id uuid primary key references public.schools(id) on delete cascade,
  term text not null default 'Term 2'
    check (term in ('Term 1','Term 2','Term 3')),
  academic_year text not null default '2026',
  grading_system text not null default 'CBE'
    check (grading_system in ('CBE','PERCENTAGE')),
  rubric_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  grade text not null,
  created_at timestamptz not null default now(),
  unique (school_id, grade),
  unique (id, school_id)
);

create table if not exists public.streams (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (school_id, name),
  unique (id, school_id)
);

create table if not exists public.class_streams (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null,
  stream_id uuid not null,
  class_teacher_id uuid,
  created_at timestamptz not null default now(),
  unique (school_id, class_id, stream_id),
  foreign key (class_id, school_id)
    references public.classes(id, school_id) on delete cascade,
  foreign key (stream_id, school_id)
    references public.streams(id, school_id) on delete cascade
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  code text,
  category text default 'Core',
  created_at timestamptz not null default now(),
  unique (school_id, name),
  unique (id, school_id)
);

create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_id text not null,
  full_name text not null,
  role text not null
    check (role in ('Teacher','Deputy','Principal','Bursar','Librarian','Major Admin')),
  phone text not null,
  email text,
  status text not null default 'active'
    check (status in ('active','on leave','inactive')),
  user_id uuid,
  created_at timestamptz not null default now(),
  unique (school_id, staff_id),
  unique (school_id, email),
  unique (id, school_id)
);

create table if not exists public.staff_subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_id uuid not null,
  subject_id uuid not null,
  unique (school_id, staff_id, subject_id),
  foreign key (staff_id, school_id)
    references public.staff(id, school_id) on delete cascade,
  foreign key (subject_id, school_id)
    references public.subjects(id, school_id) on delete cascade
);

create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  full_name text not null,
  phone text not null,
  relationship text not null
    check (relationship in ('Mother','Father','Guardian')),
  status text not null default 'active',
  created_at timestamptz not null default now(),
  unique (school_id, phone, full_name),
  unique (id, school_id)
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  adm_no text not null,
  full_name text not null,
  class_id uuid not null,
  stream_id uuid not null,
  pathway text not null
    check (pathway in ('STEM','Social Sciences','Arts & Sports Science')),
  status text not null default 'active'
    check (status in ('active','transferred','graduated','inactive')),
  created_at timestamptz not null default now(),
  unique (school_id, adm_no),
  unique (id, school_id),
  foreign key (class_id, school_id)
    references public.classes(id, school_id),
  foreign key (stream_id, school_id)
    references public.streams(id, school_id)
);

create table if not exists public.student_parents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  parent_id uuid not null,
  unique (school_id, student_id, parent_id),
  foreign key (student_id, school_id)
    references public.students(id, school_id) on delete cascade,
  foreign key (parent_id, school_id)
    references public.parents(id, school_id) on delete cascade
);

create table if not exists public.teaching_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_id uuid not null,
  subject_id uuid not null,
  class_id uuid not null,
  stream_id uuid not null,
  created_at timestamptz not null default now(),
  unique (school_id, staff_id, subject_id, class_id, stream_id),
  foreign key (staff_id, school_id)
    references public.staff(id, school_id) on delete cascade,
  foreign key (subject_id, school_id)
    references public.subjects(id, school_id) on delete cascade,
  foreign key (class_id, school_id)
    references public.classes(id, school_id) on delete cascade,
  foreign key (stream_id, school_id)
    references public.streams(id, school_id) on delete cascade
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null
    check (category in ('General Notice','School Events','Academic Updates','Meeting Notices','Emergency Notices','Other')),
  audience text not null
    check (audience in ('All Parents','Parents of a Grade','Parents of a Class','Individual Parents','All Teachers','Selected Staff')),
  grade text,
  class_id uuid,
  attachment_url text,
  status text not null default 'Draft'
    check (status in ('Draft','Opened in WhatsApp')),
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.announcement_recipients (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  announcement_id uuid not null,
  parent_id uuid,
  staff_id uuid,
  phone text not null,
  name text not null,
  status text not null default 'Draft',
  created_at timestamptz not null default now(),
  foreign key (announcement_id, school_id)
    references public.announcements(id, school_id) on delete cascade
);

create table if not exists public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  announcement_id uuid,
  channel text not null default 'WhatsApp',
  recipient_phone text,
  status text not null default 'Opened in WhatsApp',
  created_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists public.counters (
  school_id uuid primary key references public.schools(id) on delete cascade,
  last_adm_seq int not null default 0,
  last_staff_seq int not null default 0
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'school_settings','classes','streams','class_streams','subjects','staff',
    'staff_subjects','parents','students','student_parents','teaching_assignments',
    'announcements','announcement_recipients','communication_logs','activity_log','counters'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
    execute format('revoke all on public.%I from anon', table_name);
    execute format('drop policy if exists "read own school" on public.%I', table_name);
    execute format(
      'create policy "read own school" on public.%I for select using (school_id = public.my_school_id())',
      table_name
    );
    execute format('drop policy if exists "admins write own school" on public.%I', table_name);
    execute format(
      'create policy "admins write own school" on public.%I for all
       using (school_id = public.my_school_id() and public.my_role() in (''Major Admin'',''Principal'',''Deputy''))
       with check (school_id = public.my_school_id() and public.my_role() in (''Major Admin'',''Principal'',''Deputy''))',
      table_name
    );
  end loop;
end;
$$;

drop policy if exists "major admin write settings" on public.school_settings;
create policy "major admin write settings"
  on public.school_settings for all
  using (school_id = public.my_school_id() and public.my_role() = 'Major Admin')
  with check (school_id = public.my_school_id() and public.my_role() = 'Major Admin');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'announcements_id_school_key'
      and conrelid = 'public.announcements'::regclass
  ) then
    alter table public.announcements
      add constraint announcements_id_school_key unique (id, school_id);
  end if;
end;
$$;

create or replace function public.register_student(
  p_full_name text,
  p_grade text,
  p_stream_name text,
  p_pathway text,
  p_parent_name text,
  p_relationship text,
  p_parent_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid := public.my_school_id();
  v_code text;
  v_seq int;
  v_adm text;
  v_class_id uuid;
  v_stream_id uuid;
  v_parent_id uuid;
  v_student_id uuid;
  v_has_stream boolean;
begin
  if v_school is null then
    raise exception 'No school attached';
  end if;
  if length(regexp_replace(p_parent_phone, '[^0-9]', '', 'g')) < 9 then
    raise exception 'Parent phone must be at least 9 digits';
  end if;

  select id into v_class_id
  from public.classes
  where school_id = v_school and grade = p_grade;
  if v_class_id is null then
    raise exception 'Class Grade % does not exist', p_grade;
  end if;

  select id into v_stream_id
  from public.streams
  where school_id = v_school and name = p_stream_name;
  if v_stream_id is null then
    raise exception 'Stream % does not exist', p_stream_name;
  end if;

  select exists (
    select 1
    from public.class_streams
    where school_id = v_school
      and class_id = v_class_id
      and stream_id = v_stream_id
  ) into v_has_stream;
  if not v_has_stream then
    raise exception 'Grade % has no stream %. Tick it first.', p_grade, p_stream_name;
  end if;

  select id into v_parent_id
  from public.parents
  where school_id = v_school
    and phone = p_parent_phone
    and full_name = p_parent_name;
  if v_parent_id is null then
    insert into public.parents (school_id, full_name, phone, relationship)
    values (v_school, p_parent_name, p_parent_phone, p_relationship)
    returning id into v_parent_id;
  end if;

  select code into v_code from public.schools where id = v_school;
  insert into public.counters (school_id, last_adm_seq)
  values (v_school, 1)
  on conflict (school_id) do update
    set last_adm_seq = public.counters.last_adm_seq + 1
  returning last_adm_seq into v_seq;
  v_adm := v_code || '/' || extract(year from now())::text || '/' || lpad(v_seq::text, 4, '0');

  insert into public.students (
    school_id, adm_no, full_name, class_id, stream_id, pathway
  )
  values (
    v_school, v_adm, p_full_name, v_class_id, v_stream_id, p_pathway
  )
  returning id into v_student_id;

  insert into public.student_parents (school_id, student_id, parent_id)
  values (v_school, v_student_id, v_parent_id)
  on conflict do nothing;
  insert into public.activity_log (school_id, user_id, action, detail)
  values (v_school, auth.uid(), 'Student registered', p_full_name || ' - ' || v_adm);

  return jsonb_build_object(
    'student_id', v_student_id,
    'adm_no', v_adm,
    'parent_id', v_parent_id
  );
end;
$$;

create or replace function public.register_staff(
  p_full_name text,
  p_role text,
  p_phone text,
  p_email text,
  p_subject_ids uuid[]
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
  subject_id uuid;
begin
  if v_school is null then
    raise exception 'No school attached';
  end if;
  if p_role = 'Teacher'
    and (p_subject_ids is null or array_length(p_subject_ids, 1) is null) then
    raise exception 'A teacher must have at least one subject';
  end if;

  insert into public.counters (school_id, last_staff_seq)
  values (v_school, 1)
  on conflict (school_id) do update
    set last_staff_seq = public.counters.last_staff_seq + 1
  returning last_staff_seq into v_seq;
  v_staff_id := 'ECS/STAFF/' || lpad(v_seq::text, 3, '0');

  insert into public.staff (
    school_id, staff_id, full_name, role, phone, email
  )
  values (
    v_school, v_staff_id, p_full_name, p_role, p_phone, p_email
  )
  returning id into v_id;

  foreach subject_id in array p_subject_ids
  loop
    insert into public.staff_subjects (school_id, staff_id, subject_id)
    values (v_school, v_id, subject_id)
    on conflict do nothing;
  end loop;

  insert into public.activity_log (school_id, user_id, action, detail)
  values (v_school, auth.uid(), 'Staff registered', p_full_name || ' - ' || v_staff_id);

  return jsonb_build_object('id', v_id, 'staff_id', v_staff_id);
end;
$$;

create or replace function public.set_class_streams(
  p_class_id uuid,
  p_stream_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid := public.my_school_id();
  stream_id uuid;
begin
  delete from public.class_streams as assignment
  where assignment.school_id = v_school
    and assignment.class_id = p_class_id
    and assignment.stream_id <> all(coalesce(p_stream_ids, array[]::uuid[]))
    and not exists (
      select 1
      from public.students as student
      where student.school_id = v_school
        and student.class_id = p_class_id
        and student.stream_id = assignment.stream_id
        and student.status = 'active'
    );

  foreach stream_id in array p_stream_ids
  loop
    insert into public.class_streams (school_id, class_id, stream_id)
    values (v_school, p_class_id, stream_id)
    on conflict do nothing;
  end loop;
end;
$$;

create or replace function public.move_learners(
  p_from_class uuid,
  p_from_stream uuid,
  p_to_class uuid,
  p_to_stream uuid
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid := public.my_school_id();
  v_count int;
begin
  update public.students
  set class_id = p_to_class,
      stream_id = p_to_stream
  where school_id = v_school
    and class_id = p_from_class
    and stream_id = p_from_stream
    and status = 'active';
  get diagnostics v_count = row_count;

  insert into public.activity_log (school_id, user_id, action, detail)
  values (
    v_school,
    auth.uid(),
    'Learners moved',
    v_count::text || ' learners moved'
  );
  return v_count;
end;
$$;

create or replace function public.admin_dashboard_counts()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'students', (select count(*) from public.students where school_id = public.my_school_id()),
    'staff', (select count(*) from public.staff where school_id = public.my_school_id()),
    'parents', (select count(*) from public.parents where school_id = public.my_school_id()),
    'classes', (select count(*) from public.classes where school_id = public.my_school_id()),
    'streams', (select count(*) from public.class_streams where school_id = public.my_school_id())
  );
$$;

create or replace function public.change_role(
  p_user_id uuid,
  p_new_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid := public.my_school_id();
  v_count int;
begin
  if public.my_role() <> 'Major Admin' then
    raise exception 'Only Major Admin can change roles';
  end if;

  if p_new_role = 'Major Admin' then
    null;
  else
    select count(*) into v_count
    from public.profiles
    where school_id = v_school
      and role = 'Major Admin'
      and id <> p_user_id;
    if v_count = 0 then
      raise exception 'A school must keep at least one Major Admin';
    end if;
  end if;

  update public.profiles
  set role = p_new_role,
      updated_at = now()
  where id = p_user_id
    and school_id = v_school;
end;
$$;

create or replace function public.create_school_account(
  p_name text,
  p_code text,
  p_county text,
  p_motto text,
  p_phone text,
  p_email text,
  p_owner_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid;
begin
  insert into public.schools (
    name, code, county, motto, phone, email, owner_id
  )
  values (
    p_name, p_code, p_county, p_motto, p_phone, p_email, p_owner_id
  )
  returning id into v_school;

  insert into public.school_settings (school_id)
  values (v_school)
  on conflict (school_id) do nothing;
  insert into public.counters (school_id)
  values (v_school)
  on conflict (school_id) do nothing;
  insert into public.profiles (id, school_id, role)
  values (p_owner_id, v_school, 'Major Admin')
  on conflict (id) do update
    set school_id = excluded.school_id,
        role = 'Major Admin',
        updated_at = now();

  insert into public.classes (school_id, name, grade)
  values
    (v_school,'Grade 10','10'),
    (v_school,'Grade 11','11'),
    (v_school,'Grade 12','12');
  insert into public.streams (school_id, name)
  values
    (v_school,'East'),
    (v_school,'West'),
    (v_school,'North'),
    (v_school,'South'),
    (v_school,'Central');
  insert into public.subjects (school_id, name, category)
  values
    (v_school,'English','Core'),
    (v_school,'Kiswahili','Core'),
    (v_school,'Mathematics','Core'),
    (v_school,'CSL','Core'),
    (v_school,'Chemistry','Elective'),
    (v_school,'Physics','Elective'),
    (v_school,'Biology','Elective'),
    (v_school,'History','Elective'),
    (v_school,'Business Studies','Elective'),
    (v_school,'PE','Non-Examined'),
    (v_school,'ICT Skills','Non-Examined');
  return v_school;
end;
$$;

revoke all on function public.register_student(text,text,text,text,text,text,text) from public, anon;
revoke all on function public.register_staff(text,text,text,text,uuid[]) from public, anon;
revoke all on function public.set_class_streams(uuid,uuid[]) from public, anon;
revoke all on function public.move_learners(uuid,uuid,uuid,uuid) from public, anon;
revoke all on function public.admin_dashboard_counts() from public, anon;
revoke all on function public.change_role(uuid,text) from public, anon;
revoke all on function public.create_school_account(text,text,text,text,text,text,uuid) from public, anon;

grant execute on function public.register_student(text,text,text,text,text,text,text) to authenticated;
grant execute on function public.register_staff(text,text,text,text,uuid[]) to authenticated;
grant execute on function public.set_class_streams(uuid,uuid[]) to authenticated;
grant execute on function public.move_learners(uuid,uuid,uuid,uuid) to authenticated;
grant execute on function public.admin_dashboard_counts() to authenticated;
grant execute on function public.change_role(uuid,text) to authenticated;
grant execute on function public.create_school_account(text,text,text,text,text,text,uuid) to authenticated;


-- ============================================================================
-- MIGRATION: 011_link_school_settings_to_schools.sql
-- ============================================================================\n
-- Link legacy school settings rows to their owning school.
alter table public.school_settings
  add column if not exists school_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'school_settings_school_id_fkey'
      and conrelid = 'public.school_settings'::regclass
  ) then
    alter table public.school_settings
      add constraint school_settings_school_id_fkey
      foreign key (school_id) references public.schools(id) on delete cascade;
  end if;
end;
$$;

create unique index if not exists school_settings_school_id_key
  on public.school_settings (school_id);

notify pgrst, 'reload schema';

-- ============================================================================
-- MIGRATION: 017_timetable_schema.sql
-- ============================================================================\n
-- CEREVYON TIMETABLE - CBE ONLY Grade 10-12
create table if not exists public.timetables (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  owner_id uuid not null,
  title text not null,
  term text not null default 'Term 1 - 2026',
  week int not null default 6,
  active_days text[] not null default '{Monday,Tuesday,Wednesday,Thursday,Friday}',
  status text not null default 'Draft' check (status in ('Draft','Generated','Active')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.time_slots (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  timetable_id uuid references public.timetables(id) on delete cascade,
  start_time time not null, end_time time not null,
  slot_type text not null check (slot_type in ('Normal Lesson','Short Break','Long Break','Lunch Break','Games / Clubs / Assembly / Prep')),
  lesson_number int,
  applicable_days text[] not null default '{Monday,Tuesday,Wednesday,Thursday,Friday}',
  created_at timestamptz default now()
);

create table if not exists public.timetable_subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null, code text not null, department text,
  lessons_per_week int not null default 3,
  double_lessons int not null default 0,
  room_requirement text,
  is_core boolean default false,
  is_elective boolean default false,
  is_non_examined boolean default false
);

create table if not exists public.timetable_classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  grade text not null check (grade in ('Grade 10','Grade 11','Grade 12')),
  pathway text not null check (pathway in ('STEM','Social Sciences','Arts & Sports')),
  stream_name text not null,
  home_classroom text,
  subject_ids uuid[] default '{}'
);

create table if not exists public.timetable_teachers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  full_name text not null, code text not null,
  subjects text[] default '{}',
  max_per_day int not null default 5,
  unavailable_slots jsonb default '[]'
);

create table if not exists public.timetable_allocations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  teacher_id uuid not null references public.timetable_teachers(id) on delete cascade,
  subject_code text not null,
  class_id uuid not null references public.timetable_classes(id) on delete cascade,
  is_team_teaching boolean default false
);

create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  timetable_id uuid not null references public.timetables(id) on delete cascade,
  class_id uuid not null references public.timetable_classes(id) on delete cascade,
  teacher_id uuid references public.timetable_teachers(id),
  subject_code text not null,
  day text not null, lesson_number int not null,
  room text, is_locked boolean default false,
  is_combined boolean default false,
  combined_group text
);

create table if not exists public.timetable_constraints (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  key text not null, enabled boolean default true,
  config jsonb default '{}'
);

create table if not exists public.timetable_combined_blocks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null, subject_codes text[] not null,
  scope text not null default 'Across Streams' check (scope in ('Single Stream','Across Streams')),
  grade text
);

create table if not exists public.staff_duties (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  category text not null check (category in ('Teacher','Prefect','Non-Teaching')),
  person_name text not null, role text, class_name text,
  duty_type text not null, day text not null,
  start_time time, end_time time, shift text,
  location text, supervising_teacher text,
  status text default 'Assigned' check (status in ('Assigned','Done')),
  notes text, created_at timestamptz default now()
);
-- ============================================================================
-- MIGRATION: 018_timetable_rls.sql
-- ============================================================================\n
alter table public.timetables enable row level security;
alter table public.time_slots enable row level security;
alter table public.timetable_subjects enable row level security;
alter table public.timetable_classes enable row level security;
alter table public.timetable_teachers enable row level security;
alter table public.timetable_allocations enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.timetable_constraints enable row level security;
alter table public.timetable_combined_blocks enable row level security;
alter table public.staff_duties enable row level security;

-- Same pattern for all: school isolated, owner = auth.uid()
create policy "timetable_owner_all" on public.timetables for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "timeslot_owner_all" on public.time_slots for all using (school_id in (select id from public.schools where owner_id = auth.uid())) with check (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "subject_owner_all" on public.timetable_subjects for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "class_owner_all" on public.timetable_classes for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "teacher_owner_all" on public.timetable_teachers for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "allocation_owner_all" on public.timetable_allocations for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "entry_owner_all" on public.timetable_entries for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "constraint_owner_all" on public.timetable_constraints for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "combined_owner_all" on public.timetable_combined_blocks for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "duty_owner_all" on public.staff_duties for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
-- ============================================================================
-- MIGRATION: 021_school_registration_workflows.sql
-- ============================================================================\n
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

-- ============================================================================
-- MIGRATION: 025_role_based_school_access.sql
-- ============================================================================\n
-- Apply after migrations 001-021. They create the school, staff, student,
-- result, membership, and parent-link tables used by these policies.
do $$
declare
  v_table_name text;
begin
  foreach v_table_name in array array[
    'schools', 'profiles', 'user_profiles', 'school_memberships', 'parent_user_accounts',
    'students', 'classes', 'streams', 'staff', 'subjects', 'teaching_assignments',
    'results', 'ai_uploads', 'ai_chats', 'ai_timetables', 'timetables', 'time_slots',
    'timetable_classes', 'timetable_teachers', 'timetable_allocations', 'timetable_entries'
  ]
  loop
    if to_regclass('public.' || v_table_name) is null then
      raise exception 'Role-based access migration requires public.%; apply the earlier school schema migrations first.', v_table_name;
    end if;
  end loop;
end;
$$;

create unique index if not exists timetable_teachers_id_school_unique_idx
  on public.timetable_teachers (id, school_id);
create unique index if not exists timetable_classes_id_school_unique_idx
  on public.timetable_classes (id, school_id);
create unique index if not exists timetables_id_school_unique_idx
  on public.timetables (id, school_id);
create unique index if not exists timetable_subjects_school_code_unique_idx
  on public.timetable_subjects (school_id, code);
create unique index if not exists timetable_allocations_assignment_unique_idx
  on public.timetable_allocations (school_id, teacher_id, class_id, subject_code);

do $$
begin
  if to_regclass('public.timetable_teachers') is not null then
    alter table public.timetable_teachers
      add column if not exists staff_id uuid;
    create unique index if not exists timetable_teachers_staff_id_unique_idx
      on public.timetable_teachers (staff_id)
      where staff_id is not null;
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'timetable_teachers_staff_school_fk'
      and conrelid = 'public.timetable_teachers'::regclass
  ) then
    alter table public.timetable_teachers
      add constraint timetable_teachers_staff_school_fk
      foreign key (staff_id, school_id)
      references public.staff (id, school_id)
      on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'timetable_allocations_teacher_school_fk'
      and conrelid = 'public.timetable_allocations'::regclass
  ) then
    alter table public.timetable_allocations
      add constraint timetable_allocations_teacher_school_fk
      foreign key (teacher_id, school_id)
      references public.timetable_teachers (id, school_id)
      on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'timetable_allocations_class_school_fk'
      and conrelid = 'public.timetable_allocations'::regclass
  ) then
    alter table public.timetable_allocations
      add constraint timetable_allocations_class_school_fk
      foreign key (class_id, school_id)
      references public.timetable_classes (id, school_id)
      on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'timetable_entries_timetable_school_fk'
      and conrelid = 'public.timetable_entries'::regclass
  ) then
    alter table public.timetable_entries
      add constraint timetable_entries_timetable_school_fk
      foreign key (timetable_id, school_id)
      references public.timetables (id, school_id)
      on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'timetable_entries_class_school_fk'
      and conrelid = 'public.timetable_entries'::regclass
  ) then
    alter table public.timetable_entries
      add constraint timetable_entries_class_school_fk
      foreign key (class_id, school_id)
      references public.timetable_classes (id, school_id)
      on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'timetable_entries_teacher_school_fk'
      and conrelid = 'public.timetable_entries'::regclass
  ) then
    alter table public.timetable_entries
      add constraint timetable_entries_teacher_school_fk
      foreign key (teacher_id, school_id)
      references public.timetable_teachers (id, school_id)
      on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'time_slots_timetable_school_fk'
      and conrelid = 'public.time_slots'::regclass
  ) then
    alter table public.time_slots
      add constraint time_slots_timetable_school_fk
      foreign key (timetable_id, school_id)
      references public.timetables (id, school_id)
      on delete cascade;
  end if;
end;
$$;

alter table public.results
  add column if not exists entered_by uuid default auth.uid() references auth.users(id) on delete set null,
  add column if not exists approved_by uuid references auth.users(id) on delete set null,
  add column if not exists approved_at timestamptz;

create or replace function public.has_school_membership(p_school_id uuid, p_roles text[] default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.school_memberships membership
    where membership.user_id = auth.uid()
      and membership.school_id = p_school_id
      and membership.status = 'approved'
      and (p_roles is null or membership.role = any(p_roles))
  );
$$;

create or replace function public.is_school_admin(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.schools school
      where school.id = p_school_id and school.owner_id = auth.uid()
    )
    or public.has_school_membership(p_school_id, array['school_admin']::text[])
  );
$$;

create or replace function public.teacher_has_assignment(
  p_school_id uuid,
  p_class_id uuid default null,
  p_stream_id uuid default null,
  p_subject_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.school_memberships membership
    join public.staff teacher
      on teacher.school_id = membership.school_id
     and teacher.user_id = membership.user_id
     and teacher.status = 'active'
    join public.teaching_assignments assignment
      on assignment.school_id = membership.school_id
     and assignment.staff_id = teacher.id
    where membership.user_id = auth.uid()
      and membership.school_id = p_school_id
      and membership.role = 'teacher'
      and membership.status = 'approved'
      and (p_class_id is null or assignment.class_id = p_class_id)
      and (
        p_stream_id is null
        or assignment.stream_id is null
        or assignment.stream_id = p_stream_id
      )
      and (p_subject_id is null or assignment.subject_id = p_subject_id)
  );
$$;

create or replace function public.teacher_can_read_result(
  p_school_id uuid,
  p_admission_number text,
  p_subject text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students student
    join public.teaching_assignments assignment
      on assignment.school_id = student.school_id
     and assignment.class_id = student.class_id
     and (assignment.stream_id is null or assignment.stream_id = student.stream_id)
    join public.staff teacher
      on teacher.id = assignment.staff_id
     and teacher.school_id = assignment.school_id
     and teacher.user_id = auth.uid()
     and teacher.status = 'active'
    join public.school_memberships membership
      on membership.user_id = teacher.user_id
     and membership.school_id = assignment.school_id
     and membership.role = 'teacher'
     and membership.status = 'approved'
    join public.subjects subject
      on subject.id = assignment.subject_id
     and subject.school_id = assignment.school_id
    where student.school_id = p_school_id
      and lower(btrim(student.adm_no)) = lower(btrim(p_admission_number))
      and lower(btrim(subject.name)) = lower(btrim(p_subject))
  );
$$;

create or replace function public.my_timetable_teacher_id(p_school_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select timetable_teacher.id
  from public.timetable_teachers timetable_teacher
  join public.staff teacher
    on teacher.id = timetable_teacher.staff_id
   and teacher.school_id = timetable_teacher.school_id
   and teacher.user_id = auth.uid()
   and teacher.role = 'Teacher'
   and teacher.status = 'active'
  join public.school_memberships membership
    on membership.user_id = teacher.user_id
   and membership.school_id = teacher.school_id
   and membership.role = 'teacher'
   and membership.status = 'approved'
  where timetable_teacher.school_id = p_school_id
  limit 1;
$$;

create or replace function public.teacher_has_timetable_assignment(
  p_school_id uuid,
  p_timetable_teacher_id uuid,
  p_class_id uuid default null,
  p_subject_code text default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.timetable_teachers timetable_teacher
    join public.staff teacher
      on teacher.id = timetable_teacher.staff_id
     and teacher.school_id = timetable_teacher.school_id
     and teacher.user_id = auth.uid()
     and teacher.role = 'Teacher'
     and teacher.status = 'active'
    join public.school_memberships membership
      on membership.user_id = teacher.user_id
     and membership.school_id = teacher.school_id
     and membership.role = 'teacher'
     and membership.status = 'approved'
    join public.timetable_allocations allocation
      on allocation.school_id = timetable_teacher.school_id
     and allocation.teacher_id = timetable_teacher.id
    where timetable_teacher.id = p_timetable_teacher_id
      and timetable_teacher.school_id = p_school_id
      and (p_class_id is null or allocation.class_id = p_class_id)
      and (p_subject_code is null or allocation.subject_code = p_subject_code)
  );
$$;

create or replace function public.teacher_can_read_timetable(
  p_school_id uuid,
  p_timetable_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.timetable_entries entry
    where entry.school_id = p_school_id
      and entry.timetable_id = p_timetable_id
      and entry.teacher_id = public.my_timetable_teacher_id(p_school_id)
      and public.teacher_has_timetable_assignment(
        p_school_id,
        entry.teacher_id,
        entry.class_id,
        entry.subject_code
      )
  );
$$;

create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    case when exists (
      select 1 from public.schools school
      where school.owner_id = auth.uid()
    ) or exists (
      select 1 from public.school_memberships membership
      where membership.user_id = auth.uid()
        and membership.role = 'school_admin'
        and membership.status = 'approved'
    ) then 'Major Admin' end,
    (select profile.role from public.profiles profile where profile.id = auth.uid()),
    (select case
      when profile.role in ('admin', 'school_admin') then 'Major Admin'
      else profile.role
    end from public.user_profiles profile where profile.id = auth.uid())
  );
$$;

drop policy if exists "Users can read their own schools" on public.schools;
drop policy if exists school_members_read_their_school on public.schools;
create policy school_members_read_their_school
  on public.schools for select to authenticated
  using (
    owner_id = auth.uid()
    or public.has_school_membership(id, array['teacher','parent']::text[])
  );

create table if not exists public.school_audit_log (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  created_at timestamptz not null default now()
);

create index if not exists school_audit_log_school_created_idx
  on public.school_audit_log (school_id, created_at desc);

alter table public.school_audit_log enable row level security;
revoke all on public.school_audit_log from anon, authenticated;
grant select on public.school_audit_log to authenticated;

drop policy if exists school_admin_read_audit_log on public.school_audit_log;
create policy school_admin_read_audit_log
  on public.school_audit_log for select to authenticated
  using (public.is_school_admin(school_id));

create or replace function public.audit_school_data_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_data jsonb;
  row_school_id uuid;
  row_id text;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
  else
    row_data := to_jsonb(new);
  end if;

  row_school_id := nullif(row_data ->> 'school_id', '')::uuid;
  row_id := coalesce(row_data ->> 'id', row_data ->> 'school_id');
  if row_school_id is not null then
    insert into public.school_audit_log (school_id, actor_user_id, action, entity, entity_id)
    values (row_school_id, auth.uid(), lower(tg_op), tg_table_name, row_id);
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop policy if exists teacher_read_own_timetable_teacher on public.timetable_teachers;
create policy teacher_read_own_timetable_teacher
  on public.timetable_teachers for select to authenticated
  using (id = public.my_timetable_teacher_id(school_id));

drop policy if exists teacher_read_own_timetable_allocations on public.timetable_allocations;
create policy teacher_read_own_timetable_allocations
  on public.timetable_allocations for select to authenticated
  using (
    public.teacher_has_timetable_assignment(school_id, teacher_id, class_id, subject_code)
  );

drop policy if exists teacher_read_assigned_timetable_entries on public.timetable_entries;
create policy teacher_read_assigned_timetable_entries
  on public.timetable_entries for select to authenticated
  using (
    public.teacher_has_timetable_assignment(school_id, teacher_id, class_id, subject_code)
  );

drop policy if exists teacher_read_assigned_timetable_classes on public.timetable_classes;
create policy teacher_read_assigned_timetable_classes
  on public.timetable_classes for select to authenticated
  using (
    exists (
      select 1
      from public.timetable_allocations allocation
      where allocation.school_id = timetable_classes.school_id
        and allocation.class_id = timetable_classes.id
        and public.teacher_has_timetable_assignment(
          timetable_classes.school_id,
          public.my_timetable_teacher_id(timetable_classes.school_id),
          timetable_classes.id
        )
    )
  );

drop policy if exists teacher_read_assigned_timetable_subjects on public.timetable_subjects;
create policy teacher_read_assigned_timetable_subjects
  on public.timetable_subjects for select to authenticated
  using (
    exists (
      select 1
      from public.timetable_allocations allocation
      where allocation.school_id = timetable_subjects.school_id
        and allocation.subject_code = timetable_subjects.code
        and public.teacher_has_timetable_assignment(
          timetable_subjects.school_id,
          public.my_timetable_teacher_id(timetable_subjects.school_id),
          allocation.class_id,
          timetable_subjects.code
        )
    )
  );

drop policy if exists teacher_read_assigned_timetables on public.timetables;
create policy teacher_read_assigned_timetables
  on public.timetables for select to authenticated
  using (public.teacher_can_read_timetable(school_id, id));

drop policy if exists teacher_read_assigned_time_slots on public.time_slots;
create policy teacher_read_assigned_time_slots
  on public.time_slots for select to authenticated
  using (
    timetable_id is not null
    and public.teacher_can_read_timetable(school_id, timetable_id)
  );

do $$
declare
  v_table_name text;
begin
  foreach v_table_name in array array[
    'school_settings', 'classes', 'streams', 'class_streams', 'subjects', 'staff',
    'staff_subjects', 'parents', 'students', 'student_parents', 'teaching_assignments',
    'announcements', 'announcement_recipients', 'communication_logs', 'activity_log',
    'counters', 'results', 'custom_rubrics', 'ai_uploads', 'ai_chats', 'ai_timetables',
    'timetables', 'time_slots', 'timetable_subjects', 'timetable_classes',
    'timetable_teachers', 'timetable_allocations', 'timetable_entries',
    'timetable_constraints', 'timetable_combined_blocks', 'staff_duties',
    'attendance', 'books', 'lessons', 'transport_routes'
  ]
  loop
    if to_regclass('public.' || v_table_name) is null then
      continue;
    end if;
    if not exists (
      select 1
      from information_schema.columns column_info
      where column_info.table_schema = 'public'
        and column_info.table_name = v_table_name
        and column_info.column_name = 'school_id'
    ) then
      continue;
    end if;

    execute format('alter table public.%I enable row level security', v_table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', v_table_name);
    execute format('revoke all on public.%I from anon', v_table_name);
    execute format('drop policy if exists "read own school" on public.%I', v_table_name);
    execute format('drop policy if exists "admins write own school" on public.%I', v_table_name);
    execute format('drop policy if exists school_admin_read_school_rows on public.%I', v_table_name);
    execute format('drop policy if exists school_admin_manage_school_rows on public.%I', v_table_name);
    execute format(
      'create policy school_admin_read_school_rows on public.%I for select to authenticated using (public.is_school_admin(school_id))',
      v_table_name
    );
    execute format(
      'create policy school_admin_manage_school_rows on public.%I for all to authenticated using (public.is_school_admin(school_id)) with check (public.is_school_admin(school_id))',
      v_table_name
    );

    execute format('drop trigger if exists school_audit_%I on public.%I', v_table_name, v_table_name);
    execute format(
      'create trigger school_audit_%I after insert or update or delete on public.%I for each row execute function public.audit_school_data_change()',
      v_table_name, v_table_name
    );
  end loop;
end;
$$;

drop policy if exists "Users can read their own school results" on public.results;
drop policy if exists "Users can create results for their own school" on public.results;
drop policy if exists "Users can update their own school results" on public.results;
drop policy if exists "Users can delete their own school results" on public.results;

drop policy if exists teacher_read_assigned_students on public.students;
create policy teacher_read_assigned_students
  on public.students for select to authenticated
  using (public.teacher_has_assignment(school_id, class_id, stream_id));

drop policy if exists teacher_read_assigned_classes on public.classes;
create policy teacher_read_assigned_classes
  on public.classes for select to authenticated
  using (public.teacher_has_assignment(school_id, id));

drop policy if exists teacher_read_assigned_streams on public.streams;
create policy teacher_read_assigned_streams
  on public.streams for select to authenticated
  using (public.teacher_has_assignment(school_id, null, id));

drop policy if exists teacher_read_assigned_subjects on public.subjects;
create policy teacher_read_assigned_subjects
  on public.subjects for select to authenticated
  using (public.teacher_has_assignment(school_id, null, null, id));

drop policy if exists teacher_read_own_staff_record on public.staff;
create policy teacher_read_own_staff_record
  on public.staff for select to authenticated
  using (user_id = auth.uid() and public.has_school_membership(school_id, array['teacher']::text[]));

drop policy if exists teacher_read_own_assignments on public.teaching_assignments;
create policy teacher_read_own_assignments
  on public.teaching_assignments for select to authenticated
  using (public.teacher_has_assignment(school_id, class_id, stream_id, subject_id));

drop policy if exists teacher_read_assigned_results on public.results;
create policy teacher_read_assigned_results
  on public.results for select to authenticated
  using (public.teacher_can_read_result(school_id, adm_no, subject));

drop policy if exists teacher_insert_assigned_draft_results on public.results;
create policy teacher_insert_assigned_draft_results
  on public.results for insert to authenticated
  with check (
    status = 'Draft'
    and entered_by = auth.uid()
    and approved_by is null
    and approved_at is null
    and public.teacher_can_read_result(school_id, adm_no, subject)
  );

drop policy if exists teacher_update_own_draft_results on public.results;
create policy teacher_update_own_draft_results
  on public.results for update to authenticated
  using (
    status = 'Draft'
    and entered_by = auth.uid()
    and public.teacher_can_read_result(school_id, adm_no, subject)
  )
  with check (
    status = 'Draft'
    and entered_by = auth.uid()
    and approved_by is null
    and approved_at is null
    and public.teacher_can_read_result(school_id, adm_no, subject)
  );

drop policy if exists "AI uploads owner read" on public.ai_uploads;
drop policy if exists "AI uploads owner insert" on public.ai_uploads;
drop policy if exists "AI uploads owner update" on public.ai_uploads;
drop policy if exists "AI uploads owner delete" on public.ai_uploads;
drop policy if exists ai_uploads_read_own_or_admin on public.ai_uploads;
create policy ai_uploads_read_own_or_admin
  on public.ai_uploads for select to authenticated
  using (user_id = auth.uid() or public.is_school_admin(school_id));
drop policy if exists ai_uploads_insert_own on public.ai_uploads;
create policy ai_uploads_insert_own
  on public.ai_uploads for insert to authenticated
  with check (user_id = auth.uid() and (
    public.is_school_admin(school_id)
    or public.has_school_membership(school_id, array['teacher','parent']::text[])
  ));
drop policy if exists ai_uploads_update_own on public.ai_uploads;
create policy ai_uploads_update_own
  on public.ai_uploads for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and (
    public.is_school_admin(school_id)
    or public.has_school_membership(school_id, array['teacher','parent']::text[])
  ));
drop policy if exists ai_uploads_delete_own on public.ai_uploads;
create policy ai_uploads_delete_own
  on public.ai_uploads for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "AI chats owner read" on public.ai_chats;
drop policy if exists "AI chats owner insert" on public.ai_chats;
drop policy if exists "AI chats owner delete" on public.ai_chats;
drop policy if exists ai_chats_read_own_or_admin on public.ai_chats;
create policy ai_chats_read_own_or_admin
  on public.ai_chats for select to authenticated
  using (user_id = auth.uid() or public.is_school_admin(school_id));
drop policy if exists ai_chats_insert_own on public.ai_chats;
create policy ai_chats_insert_own
  on public.ai_chats for insert to authenticated
  with check (user_id = auth.uid() and (
    public.is_school_admin(school_id)
    or public.has_school_membership(school_id, array['teacher','parent']::text[])
  ));
drop policy if exists ai_chats_delete_own on public.ai_chats;
create policy ai_chats_delete_own
  on public.ai_chats for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "AI timetables owner read" on public.ai_timetables;
drop policy if exists "AI timetables owner insert" on public.ai_timetables;
drop policy if exists "AI timetables owner update" on public.ai_timetables;
drop policy if exists "AI timetables owner delete" on public.ai_timetables;
drop policy if exists ai_timetables_read_own_or_admin on public.ai_timetables;
create policy ai_timetables_read_own_or_admin
  on public.ai_timetables for select to authenticated
  using (user_id = auth.uid() or public.is_school_admin(school_id));
drop policy if exists ai_timetables_insert_own on public.ai_timetables;
create policy ai_timetables_insert_own
  on public.ai_timetables for insert to authenticated
  with check (user_id = auth.uid() and (
    public.is_school_admin(school_id)
    or public.has_school_membership(school_id, array['teacher','parent']::text[])
  ));
drop policy if exists ai_timetables_update_own on public.ai_timetables;
create policy ai_timetables_update_own
  on public.ai_timetables for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and (
    public.is_school_admin(school_id)
    or public.has_school_membership(school_id, array['teacher','parent']::text[])
  ));
drop policy if exists ai_timetables_delete_own on public.ai_timetables;
create policy ai_timetables_delete_own
  on public.ai_timetables for delete to authenticated
  using (user_id = auth.uid());

do $$
declare
  v_table_name text;
begin
  foreach v_table_name in array array[
    'company_staff', 'company_audit_log', 'company_flags', 'company_school_requests',
    'subscriptions', 'mpesa_transactions', 'support_tickets', 'company_bootstrap_state',
    'company_branding', 'pricing_history', 'pricing_settings'
  ]
  loop
    if to_regclass('public.' || v_table_name) is not null then
      execute format('alter table public.%I enable row level security', v_table_name);
      execute format('revoke all on public.%I from anon, authenticated', v_table_name);
    end if;
  end loop;
end;
$$;

-- ============================================================================
-- MIGRATION: 026_school_admin_succession.sql
-- ============================================================================\n
alter table public.staff
  alter column phone drop not null;

create table if not exists public.school_admin_transfer_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  invited_teacher_id uuid not null references auth.users(id) on delete restrict,
  invited_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  responded_at timestamptz,
  check (invited_teacher_id <> invited_by)
);

create unique index if not exists school_one_active_admin_idx
  on public.school_memberships (school_id)
  where role = 'school_admin' and status = 'approved';

create unique index if not exists school_one_pending_admin_transfer_idx
  on public.school_admin_transfer_invitations (school_id)
  where status = 'pending';

create index if not exists school_admin_transfer_invitee_idx
  on public.school_admin_transfer_invitations (invited_teacher_id, created_at desc);

create table if not exists public.school_admin_transfer_history (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  invitation_id uuid unique references public.school_admin_transfer_invitations(id) on delete set null,
  previous_admin_id uuid references auth.users(id) on delete set null,
  previous_admin_name text not null,
  previous_admin_email text not null,
  new_admin_id uuid references auth.users(id) on delete set null,
  new_admin_name text not null,
  new_admin_email text not null,
  transferred_at timestamptz not null default now()
);

create index if not exists school_admin_transfer_history_school_time_idx
  on public.school_admin_transfer_history (school_id, transferred_at desc);

alter table public.school_admin_transfer_invitations enable row level security;
alter table public.school_admin_transfer_history enable row level security;
revoke all on public.school_admin_transfer_invitations from anon, authenticated;
revoke all on public.school_admin_transfer_history from anon, authenticated;
grant select on public.school_admin_transfer_invitations to authenticated;
grant select on public.school_admin_transfer_history to authenticated;
grant select on public.school_memberships to authenticated;

drop policy if exists school_admin_read_school_memberships
  on public.school_memberships;
create policy school_admin_read_school_memberships
  on public.school_memberships for select to authenticated
  using (public.is_school_admin(school_id));

drop policy if exists school_admin_transfer_invitation_read_participants
  on public.school_admin_transfer_invitations;
create policy school_admin_transfer_invitation_read_participants
  on public.school_admin_transfer_invitations for select to authenticated
  using (
    invited_by = auth.uid()
    or invited_teacher_id = auth.uid()
    or public.is_school_admin(school_id)
  );

drop policy if exists school_admin_transfer_history_read_admin
  on public.school_admin_transfer_history;
create policy school_admin_transfer_history_read_admin
  on public.school_admin_transfer_history for select to authenticated
  using (public.is_school_admin(school_id));

create or replace function public.create_school_admin_transfer_invitation(
  p_school_id uuid,
  p_teacher_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_owner_id uuid;
  v_admin_id uuid;
  v_admin_count integer;
  v_invitation_id uuid;
  v_expires_at timestamptz;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before inviting a school administrator.' using errcode = '42501';
  end if;

  select school.owner_id into v_owner_id
  from public.schools school
  where school.id = p_school_id
  for update;
  if not found then
    raise exception 'School not found.';
  end if;

  update public.school_admin_transfer_invitations
  set status = 'expired', responded_at = now()
  where school_id = p_school_id
    and status = 'pending'
    and expires_at <= now();

  select count(*) into v_admin_count
  from public.school_memberships membership
  where membership.school_id = p_school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved';

  if v_admin_count = 0 and v_owner_id = auth.uid() then
    insert into public.school_memberships (user_id, school_id, role, status)
    values (auth.uid(), p_school_id, 'school_admin', 'approved')
    on conflict (user_id, school_id) do update
      set role = 'school_admin', status = 'approved', updated_at = now();
    v_admin_count := 1;
  end if;

  if v_admin_count <> 1 then
    raise exception 'This school must have exactly one active administrator before a transfer.';
  end if;

  select membership.user_id into v_admin_id
  from public.school_memberships membership
  where membership.school_id = p_school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved'
  for update;

  if v_admin_id <> auth.uid() or (v_owner_id is not null and v_owner_id <> auth.uid()) then
    raise exception 'Only the current primary administrator can invite a successor.'
      using errcode = '42501';
  end if;

  if p_teacher_user_id = auth.uid() or not exists (
    select 1
    from public.school_memberships membership
    join public.staff teacher
      on teacher.user_id = membership.user_id
     and teacher.school_id = membership.school_id
     and teacher.role = 'Teacher'
     and teacher.status = 'active'
    where membership.user_id = p_teacher_user_id
      and membership.school_id = p_school_id
      and membership.role = 'teacher'
      and membership.status = 'approved'
  ) then
    raise exception 'Select an active, approved teacher from this school.';
  end if;

  insert into public.school_admin_transfer_invitations (
    school_id, invited_teacher_id, invited_by
  )
  values (p_school_id, p_teacher_user_id, auth.uid())
  returning id, expires_at into v_invitation_id, v_expires_at;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    p_school_id, auth.uid(), 'administrator_transfer_invited',
    'school_admin_transfer_invitations', v_invitation_id::text
  );

  return jsonb_build_object('id', v_invitation_id, 'expires_at', v_expires_at);
end;
$$;

create or replace function public.accept_school_admin_transfer_invitation(
  p_invitation_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_invitation public.school_admin_transfer_invitations%rowtype;
  v_owner_id uuid;
  v_admin_id uuid;
  v_admin_count integer;
  v_previous_email text;
  v_previous_name text;
  v_new_email text;
  v_new_name text;
  v_previous_staff_id uuid;
  v_history_id bigint;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before accepting this administrator appointment.'
      using errcode = '42501';
  end if;

  select invitation.* into v_invitation
  from public.school_admin_transfer_invitations invitation
  where invitation.id = p_invitation_id
  for update;
  if not found or v_invitation.invited_teacher_id <> auth.uid() then
    raise exception 'This administrator invitation is not assigned to your account.'
      using errcode = '42501';
  end if;
  if v_invitation.status <> 'pending' then
    raise exception 'This administrator invitation is no longer pending.';
  end if;
  if v_invitation.expires_at <= now() then
    update public.school_admin_transfer_invitations
    set status = 'expired', responded_at = now()
    where id = v_invitation.id;
    return jsonb_build_object('status', 'expired');
  end if;

  select school.owner_id into v_owner_id
  from public.schools school
  where school.id = v_invitation.school_id
  for update;
  if not found then
    raise exception 'School not found.';
  end if;

  select count(*) into v_admin_count
  from public.school_memberships membership
  where membership.school_id = v_invitation.school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved';
  if v_admin_count <> 1 then
    raise exception 'The current administrator appointment is not in a transferable state.';
  end if;

  select membership.user_id into v_admin_id
  from public.school_memberships membership
  where membership.school_id = v_invitation.school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved'
  for update;
  if v_admin_id <> v_invitation.invited_by
    or (v_owner_id is not null and v_owner_id <> v_invitation.invited_by) then
    raise exception 'The inviting administrator is no longer the current primary administrator.';
  end if;

  if not exists (
    select 1
    from public.school_memberships membership
    join public.staff teacher
      on teacher.user_id = membership.user_id
     and teacher.school_id = membership.school_id
     and teacher.role = 'Teacher'
     and teacher.status = 'active'
    where membership.user_id = auth.uid()
      and membership.school_id = v_invitation.school_id
      and membership.role = 'teacher'
      and membership.status = 'approved'
  ) then
    raise exception 'You must remain an active, approved teacher to accept this appointment.'
      using errcode = '42501';
  end if;

  select lower(auth_user.email), profile.full_name
    into v_previous_email, v_previous_name
  from auth.users auth_user
  join public.user_profiles profile on profile.id = auth_user.id
  where auth_user.id = v_invitation.invited_by;
  if not found then
    raise exception 'The current administrator profile is missing.';
  end if;

  select lower(auth_user.email), profile.full_name
    into v_new_email, v_new_name
  from auth.users auth_user
  join public.user_profiles profile on profile.id = auth_user.id
  where auth_user.id = auth.uid();
  if not found then
    raise exception 'The invited teacher profile is missing.';
  end if;

  update public.school_memberships
  set role = 'teacher', updated_at = now()
  where user_id = v_invitation.invited_by
    and school_id = v_invitation.school_id
    and role = 'school_admin'
    and status = 'approved';

  update public.school_memberships
  set role = 'school_admin', updated_at = now()
  where user_id = auth.uid()
    and school_id = v_invitation.school_id
    and role = 'teacher'
    and status = 'approved';

  update public.profiles
  set role = 'Teacher', school_id = v_invitation.school_id, updated_at = now()
  where id = v_invitation.invited_by;
  if not found then
    insert into public.profiles (id, school_id, role)
    values (v_invitation.invited_by, v_invitation.school_id, 'Teacher');
  end if;

  update public.profiles
  set role = 'Major Admin', school_id = v_invitation.school_id, updated_at = now()
  where id = auth.uid();
  if not found then
    insert into public.profiles (id, school_id, role)
    values (auth.uid(), v_invitation.school_id, 'Major Admin');
  end if;

  update public.user_profiles
  set role = 'teacher', updated_at = now()
  where id = v_invitation.invited_by;
  update public.user_profiles
  set role = 'school_admin', updated_at = now()
  where id = auth.uid();

  update public.staff
  set role = 'Teacher', status = 'active'
  where school_id = v_invitation.school_id
    and user_id = v_invitation.invited_by;
  if not found then
    select id into v_previous_staff_id
    from public.staff
    where school_id = v_invitation.school_id
      and user_id is null
      and lower(email) = v_previous_email
    limit 1
    for update;

    if v_previous_staff_id is not null then
      update public.staff
      set user_id = v_invitation.invited_by, role = 'Teacher', status = 'active'
      where id = v_previous_staff_id;
    else
      insert into public.staff (
        school_id, staff_id, full_name, role, phone, email, status, user_id
      )
      values (
        v_invitation.school_id,
        'SUCCESSION-' || replace(v_invitation.invited_by::text, '-', ''),
        v_previous_name,
        'Teacher',
        null,
        v_previous_email,
        'active',
        v_invitation.invited_by
      );
    end if;
  end if;

  update public.staff
  set role = 'Major Admin', status = 'active'
  where school_id = v_invitation.school_id
    and user_id = auth.uid();

  update public.schools
  set owner_id = auth.uid(),
      admin_name = v_new_name,
      admin_email = v_new_email
  where id = v_invitation.school_id;

  update public.school_admin_transfer_invitations
  set status = 'accepted', responded_at = now()
  where id = v_invitation.id;

  insert into public.school_admin_transfer_history (
    school_id, invitation_id, previous_admin_id, previous_admin_name,
    previous_admin_email, new_admin_id, new_admin_name, new_admin_email
  )
  values (
    v_invitation.school_id, v_invitation.id, v_invitation.invited_by,
    v_previous_name, v_previous_email, auth.uid(), v_new_name, v_new_email
  )
  returning id into v_history_id;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    v_invitation.school_id, auth.uid(), 'administrator_transferred',
    'school_admin_transfer_history', v_history_id::text
  );

  return jsonb_build_object(
    'status', 'accepted',
    'school_id', v_invitation.school_id,
    'new_admin_id', auth.uid()
  );
end;
$$;

create or replace function public.decline_school_admin_transfer_invitation(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_updated integer;
  v_school_id uuid;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before declining this administrator appointment.'
      using errcode = '42501';
  end if;

  update public.school_admin_transfer_invitations
  set status = 'declined', responded_at = now()
  where id = p_invitation_id
    and invited_teacher_id = auth.uid()
    and status = 'pending'
    and expires_at > now()
  returning school_id into v_school_id;
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'This administrator invitation is not available to decline.';
  end if;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    v_school_id, auth.uid(), 'administrator_transfer_declined',
    'school_admin_transfer_invitations', p_invitation_id::text
  );
end;
$$;

create or replace function public.cancel_school_admin_transfer_invitation(
  p_school_id uuid,
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_updated integer;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before cancelling this administrator invitation.'
      using errcode = '42501';
  end if;
  if not public.is_school_admin(p_school_id) then
    raise exception 'School Admin access is required.' using errcode = '42501';
  end if;

  update public.school_admin_transfer_invitations
  set status = 'cancelled', responded_at = now()
  where id = p_invitation_id
    and school_id = p_school_id
    and invited_by = auth.uid()
    and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'This administrator invitation is no longer pending.';
  end if;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    p_school_id, auth.uid(), 'administrator_transfer_cancelled',
    'school_admin_transfer_invitations', p_invitation_id::text
  );
end;
$$;

revoke all on function public.create_school_admin_transfer_invitation(uuid, uuid)
  from public, anon;
revoke all on function public.accept_school_admin_transfer_invitation(uuid)
  from public, anon;
revoke all on function public.decline_school_admin_transfer_invitation(uuid)
  from public, anon;
revoke all on function public.cancel_school_admin_transfer_invitation(uuid, uuid)
  from public, anon;
grant execute on function public.create_school_admin_transfer_invitation(uuid, uuid)
  to authenticated;
grant execute on function public.accept_school_admin_transfer_invitation(uuid)
  to authenticated;
grant execute on function public.decline_school_admin_transfer_invitation(uuid)
  to authenticated;
grant execute on function public.cancel_school_admin_transfer_invitation(uuid, uuid)
  to authenticated;

revoke all on function public.change_role(uuid, text)
  from public, anon, authenticated;

-- ============================================================================
-- MIGRATION: 027_communication_phase1.sql
-- ============================================================================\n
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
where class_id is not null and class_ids = '{}'::text[];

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
      and pg_get_constraintdef(c.oid) ilike '%status%'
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
-- ============================================================================
-- MIGRATION: 028_board_and_non_teaching_portals.sql
-- ============================================================================\n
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
      and pg_get_constraintdef(c.oid) ilike '%role%'
      and pg_get_constraintdef(c.oid) not ilike '%category%'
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
-- ============================================================================
-- MIGRATION: 029_board_performance_and_statistics.sql
-- ============================================================================\n
-- ============================================================================
-- 029_board_performance_and_statistics.sql
-- In-app communication system, Phase 4 (see COMMUNICATION_PLAN.md)
--
-- Board Portal expansions:
--   * board_performance_summary — AGGREGATE-ONLY performance (term trends,
--     per-class and per-subject averages + pass rates). Individual student
--     records are never exposed: the RPC returns counts and averages only.
--   * board_school_statistics — whole-school statistics (enrollment by
--     grade/pathway, classes, streams, staff, parents).
--
-- Access: school admins (preview/testing) and ACTIVE board members of the
-- school whose account is linked (board_members.user_id = auth.uid()).
--
-- Pass definition: CBE Meets/Exceeds or better — marks >= 41 (AL 1-4),
-- matching backend/src/utils/cbe.js grade bands.
--
-- Safe to re-run (create or replace).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. board_performance_summary
-- ----------------------------------------------------------------------------
create or replace function public.board_performance_summary(p_school_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not (
    public.is_school_admin(p_school_id)
    or exists (
      select 1
      from public.board_members bm
      where bm.school_id = p_school_id
        and bm.user_id = auth.uid()
        and bm.status = 'active'
    )
  ) then
    raise exception 'Not authorized';
  end if;

  with scored as (
    select academic_year, term, adm_no, subject, marks, updated_at
    from public.results
    where school_id = p_school_id
      and status = 'Final'
      and marks is not null
  ),
  term_recency as (
    select academic_year, term, max(updated_at) as last_updated
    from scored
    group by academic_year, term
  ),
  latest as (
    select academic_year, term
    from term_recency
    order by last_updated desc
    limit 1
  ),
  term_stats as (
    select
      tr.academic_year,
      tr.term,
      tr.last_updated,
      count(distinct s.adm_no) as learners,
      round(avg(s.marks), 1) as avg_marks,
      round(100.0 * count(*) filter (where s.marks >= 41) / count(*), 1) as pass_rate
    from term_recency tr
    join scored s
      on s.academic_year = tr.academic_year and s.term = tr.term
    group by tr.academic_year, tr.term, tr.last_updated
  ),
  class_stats as (
    select
      grade,
      class_label,
      count(distinct adm_no) as learners,
      round(avg(marks), 1) as avg_marks,
      round(100.0 * count(*) filter (where marks >= 41) / count(*), 1) as pass_rate
    from scored
    where (academic_year, term) = (select academic_year, term from latest)
    group by grade, class_label
  ),
  subject_stats as (
    select
      subject,
      count(*) as entries,
      round(avg(marks), 1) as avg_marks,
      round(100.0 * count(*) filter (where marks >= 41) / count(*), 1) as pass_rate
    from scored
    where (academic_year, term) = (select academic_year, term from latest)
    group by subject
  )
  select jsonb_build_object(
    'latest_term',
      (select jsonb_build_object('academic_year', academic_year, 'term', term)
       from latest),
    'terms',
      (select coalesce(
         jsonb_agg(
           jsonb_build_object(
             'academic_year', academic_year,
             'term', term,
             'learners', learners,
             'avg_marks', avg_marks,
             'pass_rate', pass_rate
           )
           order by last_updated
         ), '[]'::jsonb)
       from term_stats),
    'by_class',
      (select coalesce(
         jsonb_agg(
           jsonb_build_object(
             'grade', grade,
             'class_label', class_label,
             'learners', learners,
             'avg_marks', avg_marks,
             'pass_rate', pass_rate
           )
           order by grade, class_label
         ), '[]'::jsonb)
       from class_stats),
    'by_subject',
      (select coalesce(
         jsonb_agg(
           jsonb_build_object(
             'subject', subject,
             'entries', entries,
             'avg_marks', avg_marks,
             'pass_rate', pass_rate
           )
           order by avg_marks desc nulls last
         ), '[]'::jsonb)
       from subject_stats)
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function public.board_performance_summary(uuid) from public, anon;
grant execute on function public.board_performance_summary(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 2. board_school_statistics
-- ----------------------------------------------------------------------------
create or replace function public.board_school_statistics(p_school_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not (
    public.is_school_admin(p_school_id)
    or exists (
      select 1
      from public.board_members bm
      where bm.school_id = p_school_id
        and bm.user_id = auth.uid()
        and bm.status = 'active'
    )
  ) then
    raise exception 'Not authorized';
  end if;

  select jsonb_build_object(
    'students', jsonb_build_object(
      'total', (
        select count(*) from public.students
        where school_id = p_school_id and status = 'active'
      ),
      'by_grade', (
        select coalesce(jsonb_agg(
          jsonb_build_object('grade', c.grade, 'count', cnt)
          order by c.grade
        ), '[]'::jsonb)
        from (
          select c.grade, count(s.id) as cnt
          from public.classes c
          left join public.students s
            on s.class_id = c.id
           and s.school_id = c.school_id
           and s.status = 'active'
          where c.school_id = p_school_id
          group by c.grade
        ) c
      ),
      'by_pathway', (
        select coalesce(jsonb_agg(
          jsonb_build_object('pathway', pathway, 'count', cnt)
          order by pathway
        ), '[]'::jsonb)
        from (
          select pathway, count(*) as cnt
          from public.students
          where school_id = p_school_id and status = 'active'
          group by pathway
        ) p
      )
    ),
    'classes', (
      select count(*) from public.classes where school_id = p_school_id
    ),
    'streams', (
      select count(*) from public.streams where school_id = p_school_id
    ),
    'staff', jsonb_build_object(
      'total', (
        select count(*) from public.staff
        where school_id = p_school_id and status = 'active'
      ),
      'teaching', (
        select count(*) from public.staff
        where school_id = p_school_id and status = 'active' and category = 'teaching'
      ),
      'non_teaching', (
        select count(*) from public.staff
        where school_id = p_school_id and status = 'active' and category = 'non-teaching'
      )
    ),
    'parents', (
      select count(*) from public.parents
      where school_id = p_school_id and status = 'active'
    )
  )
  into v_result;

  return v_result;
end;
$$;

revoke all on function public.board_school_statistics(uuid) from public, anon;
grant execute on function public.board_school_statistics(uuid) to authenticated;
-- ----------------------------------------------------------------------------
-- STEP 2 — Post-apply: reload PostgREST schema cache
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';

-- ----------------------------------------------------------------------------
-- STEP 3 — VERIFICATION QUERIES (run after apply; all must return expected)
-- ----------------------------------------------------------------------------
-- 3a. All expected tables exist (expect 1 row):
select count(*) as missing_tables
from (values
  ('results'),('custom_rubrics'),('ai_chats'),('ai_timetables'),('ai_uploads'),
  ('announcements'),('announcement_recipients'),('announcement_attachments'),
  ('device_tokens'),('board_members'),('board_documents'),('staff_duties'),
  ('counters'),('activity_log'),('parents'),('classes'),('streams'),
  ('student_parents'),('parent_user_accounts'),('school_memberships'),
  ('school_audit_log'),('communication_logs')
) as t(name)
where not exists (select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=t.name);

-- 3b. Key functions exist (expect 1 row):
select count(*) as missing_functions
from (values
  ('is_school_admin'),('my_school_id'),('my_parent_ids'),('my_staff_ids'),
  ('my_student_ids'),('my_board_member_ids'),('can_view_announcement'),
  ('resolve_portal_access'),('register_non_teaching_staff'),
  ('board_performance_summary'),('board_school_statistics'),('parent_coverage')
) as f(name)
where not exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=f.name);

-- 3c. Storage buckets exist (expect 2 rows):
select count(*) as buckets from storage.buckets where id in ('announcement-files','board-documents');

-- 3d. announcements has new Phase-1 columns (expect 4 rows):
select count(*) as new_columns from information_schema.columns
where table_schema='public' and table_name='announcements'
  and column_name in ('audiences','class_ids','scheduled_for','published_at');
