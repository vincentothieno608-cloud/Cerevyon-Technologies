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
