-- ============================================================================
-- 032_multi_school_reinforcement.sql
-- Owner requirement (2026-04-14): the platform stays strictly multi-school —
-- each school's data is private; admins can never see another school's data;
-- one parent phone may belong to several schools, and the SCHOOL CODE the
-- user picks determines which school they are working in.
--
-- Audit result (verified on live DB, 2026-04-14):
--   * Every school-scoped table already carries row-scoped admin policies
--     (school_admin_read/manage_school_rows -> is_school_admin(school_id)),
--     teacher assignment policies, and child-link parent policies. No broad
--     "read own school" policies remain (025 dropped them).
--   * The backend API middleware already demands an explicit school
--     (x-school-id / school_id) when an account touches >1 school.
--
-- This migration reinforces the two remaining edges:
--   1. my_school_ids(): canonical set of every school the signed-in user may
--      access (owned + approved memberships + parent links). Future policies
--      and multi-school UIs scope through this instead of guessing one school.
--   2. schools read policy: approved NON-OWNER school_admin members could not
--      read their own school row. The role list now includes 'school_admin'.
--
-- Safe to re-run (create or replace / drop-if-exists).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Canonical multi-school scope helper.
-- ----------------------------------------------------------------------------
create or replace function public.my_school_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select scope.school_id
  from (
    select s.id as school_id
    from public.schools s
    where s.owner_id = auth.uid()
    union
    select m.school_id
    from public.school_memberships m
    where m.user_id = auth.uid()
      and m.status = 'approved'
    union
    select pa.school_id
    from public.parent_user_accounts pa
    where pa.user_id = auth.uid()
  ) scope
  where scope.school_id is not null;
$$;

revoke all on function public.my_school_ids() from public, anon;
grant execute on function public.my_school_ids() to authenticated;

-- ----------------------------------------------------------------------------
-- 2. Reinforce the schools read policy: include approved school_admin members
--    (non-owner admins) alongside owners, teachers and parents.
-- ----------------------------------------------------------------------------
drop policy if exists school_members_read_their_school on public.schools;
create policy school_members_read_their_school
  on public.schools for select to authenticated
  using (
    owner_id = auth.uid()
    or public.has_school_membership(
      id,
      array['school_admin', 'teacher', 'parent']::text[]
    )
  );

notify pgrst, 'reload schema';