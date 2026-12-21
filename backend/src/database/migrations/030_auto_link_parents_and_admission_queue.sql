-- ============================================================================
-- 030_auto_link_parents_and_admission_queue.sql
-- Owner request (2026-04-14):
--   1. Student registration: the admin may type the FIRST admission number;
--      the app then continues the queue automatically from that number.
--      Subsequent registrations left blank keep counting from the queue.
--   2. Parent linking is AUTOMATIC: when a parent's school code + admission
--      number + student name match, the account is linked immediately
--      (parent_user_accounts + student_parents + school_memberships).
--      No school-admin approval step.
--
-- Safe to re-run (create or replace / drop-if-exists guards).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. register_student: optional admin-typed admission number + queue
--    continuation. The previous 7-parameter version is dropped so callers
--    cannot hit a stale overload; the new signature adds p_adm_no (nullable).
-- ----------------------------------------------------------------------------
drop function if exists public.register_student(text,text,text,text,text,text,text);

create or replace function public.register_student(
  p_full_name text,
  p_grade text,
  p_stream_name text,
  p_pathway text,
  p_parent_name text,
  p_relationship text,
  p_parent_phone text,
  p_adm_no text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_school uuid := public.my_school_id();
  v_code text;
  v_year text;
  v_seq int;
  v_adm text;
  v_adm_input text := nullif(btrim(p_adm_no), '');
  v_tail text;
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
  v_year := extract(year from now())::text;

  if v_adm_input is not null then
    -- Admin-typed admission number: use it as-is (duplicate-guarded) and
    -- continue the queue from it, so the next blank registration counts
    -- one above its trailing digits.
    v_adm := v_adm_input;
    if exists (
      select 1
      from public.students
      where school_id = v_school
        and adm_no = v_adm
    ) then
      raise exception 'Admission number % is already used in this school.', v_adm;
    end if;
    v_tail := substring(v_adm from '([0-9]+)$');
    if v_tail is not null and v_tail <> '' and length(v_tail) <= 9 then
      insert into public.counters (school_id, last_adm_seq)
      values (v_school, v_tail::int)
      on conflict (school_id) do update
        set last_adm_seq = greatest(public.counters.last_adm_seq, excluded.last_adm_seq);
    end if;
  else
    -- Queue mode: next number from the school counter.
    insert into public.counters (school_id, last_adm_seq)
    values (v_school, 1)
    on conflict (school_id) do update
      set last_adm_seq = public.counters.last_adm_seq + 1
    returning last_adm_seq into v_seq;
    v_adm := v_code || '/' || v_year || '/' || lpad(v_seq::text, 4, '0');
  end if;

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

revoke all on function public.register_student(text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.register_student(text,text,text,text,text,text,text,text) to authenticated;

-- ----------------------------------------------------------------------------
-- 2. submit_parent_link_request: AUTOMATIC approval.
--    Same inputs (school code + admission number + student name) and same
--    three-way match, but on match the account is linked immediately instead
--    of waiting for a school admin. The link steps mirror the approval branch
--    of review_school_request:
--      * reuse the parent record the school already holds for this phone
--        (normalized), otherwise create one from the parent's profile
--      * parent_user_accounts  (portal access)
--      * student_parents      (children list)
--      * school_memberships   (approved parent membership)
--      * parent_link_requests audit row marked 'approved'
-- ----------------------------------------------------------------------------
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
  v_user uuid := auth.uid();
  v_profile record;
  v_parent_id uuid;
begin
  select role into profile_role from public.user_profiles where id = v_user;
  if v_user is null or profile_role <> 'parent' then
    raise exception 'Only signed-in parent accounts can request a student link.' using errcode = '42501';
  end if;
  perform public.check_registration_search_limit();

  select st.id, st.school_id into matched_student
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

  select id, full_name, phone into v_profile
    from public.user_profiles
    where id = v_user;

  -- Prefer the parent record the school already holds for this phone number
  -- (the one the admin created at student registration).
  select p.id into v_parent_id
    from public.parents p
    where p.school_id = matched_student.school_id
      and nullif(btrim(p.phone), '') is not null
      and public.normalize_registration_phone(p.phone) =
          public.normalize_registration_phone(v_profile.phone)
    limit 1;

  if v_parent_id is null then
    if nullif(btrim(coalesce(v_profile.phone, '')), '') is null then
      raise exception 'Your account needs a phone number before it can be linked. Add one to your profile and try again.';
    end if;
    insert into public.parents (school_id, full_name, phone, relationship)
    values (matched_student.school_id, v_profile.full_name, v_profile.phone, 'Guardian')
    on conflict (school_id, phone, full_name) do update
      set status = 'active'
    returning id into v_parent_id;
  end if;

  -- Automatic approval: link everything in one step.
  insert into public.parent_user_accounts (user_id, school_id, parent_id)
  values (v_user, matched_student.school_id, v_parent_id)
  on conflict (user_id, school_id, parent_id) do nothing;

  insert into public.student_parents (school_id, student_id, parent_id)
  values (matched_student.school_id, matched_student.id, v_parent_id)
  on conflict do nothing;

  insert into public.school_memberships (user_id, school_id, role, status)
  values (v_user, matched_student.school_id, 'parent', 'approved')
  on conflict (user_id, school_id) do update
    set role = excluded.role,
        status = 'approved',
        updated_at = now();

  insert into public.parent_link_requests (user_id, school_id, student_id, status)
  values (v_user, matched_student.school_id, matched_student.id, 'approved')
  on conflict (user_id, student_id) do update
    set status = 'approved',
        updated_at = now();

  return 'approved';
end;
$$;

-- Signature unchanged from 021, so the existing GRANT to authenticated
-- carries over; re-assert for clarity.
revoke all on function public.submit_parent_link_request(text, text, text) from public, anon;
grant execute on function public.submit_parent_link_request(text, text, text) to authenticated;

notify pgrst, 'reload schema';