-- Run in the Supabase SQL editor as a privileged database user.
-- Replace each placeholder with the matching UUID before running.
-- The transaction is rolled back, including any unexpected successful insert.
begin;

select set_config('request.jwt.claim.sub', '<SCHOOL_A_USER_ID>', true);
set local role authenticated;

select count(*) as school_a_visible_students
from public.students;

do $$
begin
  if public.my_school_id() is distinct from '<SCHOOL_A_ID>'::uuid then
    raise exception 'School A user is not mapped to the expected school';
  end if;

  if exists (
    select 1
    from public.students
    where school_id <> public.my_school_id()
  ) then
    raise exception 'School A can read students from another school';
  end if;
end;
$$;

reset role;
select set_config('request.jwt.claim.sub', '<SCHOOL_B_USER_ID>', true);
set local role authenticated;

select count(*) as school_b_foreign_student_rows
from public.students
where school_id <> public.my_school_id();

do $$
begin
  if public.my_school_id() is distinct from '<SCHOOL_B_ID>'::uuid then
    raise exception 'School B user is not mapped to the expected school';
  end if;

  if exists (
    select 1
    from public.students
    where school_id <> public.my_school_id()
  ) then
    raise exception 'School B can read students from another school';
  end if;

  begin
    insert into public.students (
      school_id, adm_no, full_name, class_id, stream_id, pathway
    ) values (
      '<SCHOOL_A_ID>'::uuid,
      'TEST/' || gen_random_uuid()::text,
      'Hacker',
      '<CLASS_A_ID>'::uuid,
      '<STREAM_A_ID>'::uuid,
      'STEM'
    );

    raise exception 'School B unexpectedly inserted a student for School A';
  exception
    when insufficient_privilege then
      raise notice 'PASS: cross-school insert rejected by row-level security';
  end;
end;
$$;

rollback;
