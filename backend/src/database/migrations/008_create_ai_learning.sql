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

drop policy if exists "AI uploads owner read" on public.ai_uploads;
create policy "AI uploads owner read"
  on public.ai_uploads for select
  using (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI uploads owner insert" on public.ai_uploads;
create policy "AI uploads owner insert"
  on public.ai_uploads for insert
  with check (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI uploads owner update" on public.ai_uploads;
create policy "AI uploads owner update"
  on public.ai_uploads for update
  using (exists (select 1 from public.schools s where s.id = ai_uploads.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI uploads owner delete" on public.ai_uploads;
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

drop policy if exists "AI chats owner read" on public.ai_chats;
create policy "AI chats owner read"
  on public.ai_chats for select
  using (exists (select 1 from public.schools s where s.id = ai_chats.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI chats owner insert" on public.ai_chats;
create policy "AI chats owner insert"
  on public.ai_chats for insert
  with check (exists (select 1 from public.schools s where s.id = ai_chats.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI chats owner delete" on public.ai_chats;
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

drop policy if exists "AI timetables owner read" on public.ai_timetables;
create policy "AI timetables owner read"
  on public.ai_timetables for select
  using (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI timetables owner insert" on public.ai_timetables;
create policy "AI timetables owner insert"
  on public.ai_timetables for insert
  with check (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI timetables owner update" on public.ai_timetables;
create policy "AI timetables owner update"
  on public.ai_timetables for update
  using (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));

drop policy if exists "AI timetables owner delete" on public.ai_timetables;
create policy "AI timetables owner delete"
  on public.ai_timetables for delete
  using (exists (select 1 from public.schools s where s.id = ai_timetables.school_id and s.owner_id = auth.uid()));