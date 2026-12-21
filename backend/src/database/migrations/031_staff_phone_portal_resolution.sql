-- ============================================================================
-- 031_staff_phone_portal_resolution.sql
-- Owner request (2026-04-14):
--   Teachers, board members and non-teaching staff share the same login.
--   The admin registers them first (teachers: phone + role + subjects they
--   teach; non-teaching staff: phone + role/place of work; board members:
--   email/phone). When the staff member signs up (email + password + phone),
--   their PHONE NUMBER directs them to the correct portal automatically —
--   the same way parent linking now works.
--
--   resolve_portal_access() (run at login) is extended:
--     1. Board members    — email match first, then phone   -> 'board_member'
--     2. Non-teaching     — email match first, then phone   -> 'non_teaching'
--     3. Teachers (NEW)   — phone match (or email) against
--                           active teaching staff records. On match:
--                           * staff.user_id linked
--                           * school_memberships (teacher, approved)
--                             (never downgrades school_admin/parent)
--                           * public.profiles row ('Teacher', school kept)
--                           * user_profiles role set (unless established)
--                         -> 'teacher'
--
--   Established accounts (school admins, owners, linked parents/teachers)
--   are never downgraded. Safe to re-run (create or replace).
-- ============================================================================

create or replace function public.resolve_portal_access()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_phone text;
  v_board public.board_members%rowtype;
  v_staff public.staff%rowtype;
  v_role text;
  v_established boolean := false;
begin
  if v_user is null then
    return null;
  end if;
  v_email := lower(public.my_email());
  if v_email is null then
    return null;
  end if;

  select phone into v_phone from public.user_profiles where id = v_user;
  v_phone := public.normalize_registration_phone(v_phone);

  select role into v_role from public.user_profiles where id = v_user;

  v_established := coalesce(v_role, '') in ('school_admin', 'admin', 'Major Admin', 'Principal', 'Deputy')
    or (v_role = 'parent' and exists (
      select 1 from public.parent_user_accounts a where a.user_id = v_user
    ))
    or (v_role = 'teacher' and exists (
      select 1 from public.staff s where s.user_id = v_user
    ))
    or exists (
      select 1 from public.schools s where s.owner_id = v_user
    )
    or exists (
      select 1 from public.school_memberships m
      where m.user_id = v_user and m.role = 'school_admin' and m.status = 'approved'
    );

  -- 1. Board members: pre-registered email first, phone as fallback.
  select * into v_board
  from public.board_members bm
  where bm.status = 'active'
    and (
      (v_email is not null and lower(btrim(bm.email)) = v_email)
      or (
        v_phone is not null and v_phone <> ''
        and nullif(btrim(coalesce(bm.phone, '')), '') is not null
        and public.normalize_registration_phone(bm.phone) = v_phone
      )
    )
  order by case
    when v_email is not null and lower(btrim(bm.email)) = v_email then 0
    else 1
  end
  limit 1;
  if found then
    update public.board_members
    set user_id = v_user
    where id = v_board.id and user_id is null;

    if not v_established then
      insert into public.user_profiles (id, email, full_name, role)
      values (v_user, coalesce(v_email, v_board.email), v_board.full_name, 'board_member')
      on conflict (id) do update
        set role = 'board_member',
            full_name = coalesce(nullif(btrim(user_profiles.full_name), ''), excluded.full_name);
    end if;
    return 'board_member';
  end if;

  -- 2. Non-teaching staff: pre-registered email first, phone as fallback.
  select * into v_staff
  from public.staff s
  where s.status = 'active' and s.category = 'non-teaching'
    and (
      (v_email is not null and lower(btrim(coalesce(s.email, ''))) = v_email)
      or (
        v_phone is not null and v_phone <> ''
        and nullif(btrim(coalesce(s.phone, '')), '') is not null
        and public.normalize_registration_phone(s.phone) = v_phone
      )
    )
  order by case
    when v_email is not null and lower(btrim(coalesce(s.email, ''))) = v_email then 0
    else 1
  end
  limit 1;
  if found then
    update public.staff
    set user_id = v_user
    where id = v_staff.id and user_id is null;

    if not v_established then
      insert into public.user_profiles (id, email, full_name, role)
      values (v_user, coalesce(v_email, v_staff.email), v_staff.full_name, 'non_teaching')
      on conflict (id) do update
        set role = 'non_teaching',
            full_name = coalesce(nullif(btrim(user_profiles.full_name), ''), excluded.full_name);
    end if;
    return 'non_teaching';
  end if;

  -- 3. Teachers (NEW): phone match first (admin registered the staff phone),
  --    email as fallback. On match the account is connected automatically —
  --    no admin approval step.
  select * into v_staff
  from public.staff s
  where s.status = 'active' and s.category = 'teaching'
    and (
      (
        v_phone is not null and v_phone <> ''
        and nullif(btrim(coalesce(s.phone, '')), '') is not null
        and public.normalize_registration_phone(s.phone) = v_phone
      )
      or (v_email is not null and lower(btrim(coalesce(s.email, ''))) = v_email)
    )
  order by case
    when v_phone is not null and v_phone <> ''
      and nullif(btrim(coalesce(s.phone, '')), '') is not null
      and public.normalize_registration_phone(s.phone) = v_phone then 0
    else 1
  end
  limit 1;
  if found then
    update public.staff
    set user_id = v_user
    where id = v_staff.id and user_id is null;

    insert into public.school_memberships (user_id, school_id, role, status)
    values (v_user, v_staff.school_id, 'teacher', 'approved')
    on conflict (user_id, school_id) do update
      set status = 'approved',
          role = case
            when school_memberships.role in ('school_admin', 'parent')
              then school_memberships.role
            else 'teacher'
          end,
          updated_at = now();

    insert into public.profiles (id, school_id, role)
    values (v_user, v_staff.school_id, 'Teacher')
    on conflict (id) do update
      set school_id = coalesce(profiles.school_id, excluded.school_id),
          role = case
            when profiles.role in ('Major Admin', 'Principal', 'Deputy')
              then profiles.role
            else 'Teacher'
          end;

    if not v_established then
      insert into public.user_profiles (id, email, full_name, role)
      values (v_user, coalesce(v_email, v_staff.email), v_staff.full_name, 'teacher')
      on conflict (id) do update
        set role = 'teacher',
            full_name = coalesce(nullif(btrim(user_profiles.full_name), ''), excluded.full_name);
    end if;
    return 'teacher';
  end if;

  return null;
end;
$$;

revoke all on function public.resolve_portal_access() from public, anon;
grant execute on function public.resolve_portal_access() to authenticated;

notify pgrst, 'reload schema';