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