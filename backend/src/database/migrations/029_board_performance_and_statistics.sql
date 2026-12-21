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