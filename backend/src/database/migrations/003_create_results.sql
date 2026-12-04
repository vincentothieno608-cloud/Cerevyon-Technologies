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