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

-- announcement_recipients below has a composite FK (announcement_id, school_id)
-- -> announcements(id, school_id), so the unique key MUST exist before that
-- table is created. (The guarded block further down this file remains as a
-- no-op safety net.)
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

