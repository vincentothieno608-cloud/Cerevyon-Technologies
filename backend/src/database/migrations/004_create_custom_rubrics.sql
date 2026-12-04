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