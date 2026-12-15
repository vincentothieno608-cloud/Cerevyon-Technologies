alter table public.staff
  alter column phone drop not null;

create table if not exists public.school_admin_transfer_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  invited_teacher_id uuid not null references auth.users(id) on delete restrict,
  invited_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  responded_at timestamptz,
  check (invited_teacher_id <> invited_by)
);

create unique index if not exists school_one_active_admin_idx
  on public.school_memberships (school_id)
  where role = 'school_admin' and status = 'approved';

create unique index if not exists school_one_pending_admin_transfer_idx
  on public.school_admin_transfer_invitations (school_id)
  where status = 'pending';

create index if not exists school_admin_transfer_invitee_idx
  on public.school_admin_transfer_invitations (invited_teacher_id, created_at desc);

create table if not exists public.school_admin_transfer_history (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  invitation_id uuid unique references public.school_admin_transfer_invitations(id) on delete set null,
  previous_admin_id uuid references auth.users(id) on delete set null,
  previous_admin_name text not null,
  previous_admin_email text not null,
  new_admin_id uuid references auth.users(id) on delete set null,
  new_admin_name text not null,
  new_admin_email text not null,
  transferred_at timestamptz not null default now()
);

create index if not exists school_admin_transfer_history_school_time_idx
  on public.school_admin_transfer_history (school_id, transferred_at desc);

alter table public.school_admin_transfer_invitations enable row level security;
alter table public.school_admin_transfer_history enable row level security;
revoke all on public.school_admin_transfer_invitations from anon, authenticated;
revoke all on public.school_admin_transfer_history from anon, authenticated;
grant select on public.school_admin_transfer_invitations to authenticated;
grant select on public.school_admin_transfer_history to authenticated;
grant select on public.school_memberships to authenticated;

drop policy if exists school_admin_read_school_memberships
  on public.school_memberships;
create policy school_admin_read_school_memberships
  on public.school_memberships for select to authenticated
  using (public.is_school_admin(school_id));

drop policy if exists school_admin_transfer_invitation_read_participants
  on public.school_admin_transfer_invitations;
create policy school_admin_transfer_invitation_read_participants
  on public.school_admin_transfer_invitations for select to authenticated
  using (
    invited_by = auth.uid()
    or invited_teacher_id = auth.uid()
    or public.is_school_admin(school_id)
  );

drop policy if exists school_admin_transfer_history_read_admin
  on public.school_admin_transfer_history;
create policy school_admin_transfer_history_read_admin
  on public.school_admin_transfer_history for select to authenticated
  using (public.is_school_admin(school_id));

create or replace function public.create_school_admin_transfer_invitation(
  p_school_id uuid,
  p_teacher_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_owner_id uuid;
  v_admin_id uuid;
  v_admin_count integer;
  v_invitation_id uuid;
  v_expires_at timestamptz;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before inviting a school administrator.' using errcode = '42501';
  end if;

  select school.owner_id into v_owner_id
  from public.schools school
  where school.id = p_school_id
  for update;
  if not found then
    raise exception 'School not found.';
  end if;

  update public.school_admin_transfer_invitations
  set status = 'expired', responded_at = now()
  where school_id = p_school_id
    and status = 'pending'
    and expires_at <= now();

  select count(*) into v_admin_count
  from public.school_memberships membership
  where membership.school_id = p_school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved';

  if v_admin_count = 0 and v_owner_id = auth.uid() then
    insert into public.school_memberships (user_id, school_id, role, status)
    values (auth.uid(), p_school_id, 'school_admin', 'approved')
    on conflict (user_id, school_id) do update
      set role = 'school_admin', status = 'approved', updated_at = now();
    v_admin_count := 1;
  end if;

  if v_admin_count <> 1 then
    raise exception 'This school must have exactly one active administrator before a transfer.';
  end if;

  select membership.user_id into v_admin_id
  from public.school_memberships membership
  where membership.school_id = p_school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved'
  for update;

  if v_admin_id <> auth.uid() or (v_owner_id is not null and v_owner_id <> auth.uid()) then
    raise exception 'Only the current primary administrator can invite a successor.'
      using errcode = '42501';
  end if;

  if p_teacher_user_id = auth.uid() or not exists (
    select 1
    from public.school_memberships membership
    join public.staff teacher
      on teacher.user_id = membership.user_id
     and teacher.school_id = membership.school_id
     and teacher.role = 'Teacher'
     and teacher.status = 'active'
    where membership.user_id = p_teacher_user_id
      and membership.school_id = p_school_id
      and membership.role = 'teacher'
      and membership.status = 'approved'
  ) then
    raise exception 'Select an active, approved teacher from this school.';
  end if;

  insert into public.school_admin_transfer_invitations (
    school_id, invited_teacher_id, invited_by
  )
  values (p_school_id, p_teacher_user_id, auth.uid())
  returning id, expires_at into v_invitation_id, v_expires_at;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    p_school_id, auth.uid(), 'administrator_transfer_invited',
    'school_admin_transfer_invitations', v_invitation_id::text
  );

  return jsonb_build_object('id', v_invitation_id, 'expires_at', v_expires_at);
end;
$$;

create or replace function public.accept_school_admin_transfer_invitation(
  p_invitation_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_invitation public.school_admin_transfer_invitations%rowtype;
  v_owner_id uuid;
  v_admin_id uuid;
  v_admin_count integer;
  v_previous_email text;
  v_previous_name text;
  v_new_email text;
  v_new_name text;
  v_previous_staff_id uuid;
  v_history_id bigint;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before accepting this administrator appointment.'
      using errcode = '42501';
  end if;

  select invitation.* into v_invitation
  from public.school_admin_transfer_invitations invitation
  where invitation.id = p_invitation_id
  for update;
  if not found or v_invitation.invited_teacher_id <> auth.uid() then
    raise exception 'This administrator invitation is not assigned to your account.'
      using errcode = '42501';
  end if;
  if v_invitation.status <> 'pending' then
    raise exception 'This administrator invitation is no longer pending.';
  end if;
  if v_invitation.expires_at <= now() then
    update public.school_admin_transfer_invitations
    set status = 'expired', responded_at = now()
    where id = v_invitation.id;
    return jsonb_build_object('status', 'expired');
  end if;

  select school.owner_id into v_owner_id
  from public.schools school
  where school.id = v_invitation.school_id
  for update;
  if not found then
    raise exception 'School not found.';
  end if;

  select count(*) into v_admin_count
  from public.school_memberships membership
  where membership.school_id = v_invitation.school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved';
  if v_admin_count <> 1 then
    raise exception 'The current administrator appointment is not in a transferable state.';
  end if;

  select membership.user_id into v_admin_id
  from public.school_memberships membership
  where membership.school_id = v_invitation.school_id
    and membership.role = 'school_admin'
    and membership.status = 'approved'
  for update;
  if v_admin_id <> v_invitation.invited_by
    or (v_owner_id is not null and v_owner_id <> v_invitation.invited_by) then
    raise exception 'The inviting administrator is no longer the current primary administrator.';
  end if;

  if not exists (
    select 1
    from public.school_memberships membership
    join public.staff teacher
      on teacher.user_id = membership.user_id
     and teacher.school_id = membership.school_id
     and teacher.role = 'Teacher'
     and teacher.status = 'active'
    where membership.user_id = auth.uid()
      and membership.school_id = v_invitation.school_id
      and membership.role = 'teacher'
      and membership.status = 'approved'
  ) then
    raise exception 'You must remain an active, approved teacher to accept this appointment.'
      using errcode = '42501';
  end if;

  select lower(auth_user.email), profile.full_name
    into v_previous_email, v_previous_name
  from auth.users auth_user
  join public.user_profiles profile on profile.id = auth_user.id
  where auth_user.id = v_invitation.invited_by;
  if not found then
    raise exception 'The current administrator profile is missing.';
  end if;

  select lower(auth_user.email), profile.full_name
    into v_new_email, v_new_name
  from auth.users auth_user
  join public.user_profiles profile on profile.id = auth_user.id
  where auth_user.id = auth.uid();
  if not found then
    raise exception 'The invited teacher profile is missing.';
  end if;

  update public.school_memberships
  set role = 'teacher', updated_at = now()
  where user_id = v_invitation.invited_by
    and school_id = v_invitation.school_id
    and role = 'school_admin'
    and status = 'approved';

  update public.school_memberships
  set role = 'school_admin', updated_at = now()
  where user_id = auth.uid()
    and school_id = v_invitation.school_id
    and role = 'teacher'
    and status = 'approved';

  update public.profiles
  set role = 'Teacher', school_id = v_invitation.school_id, updated_at = now()
  where id = v_invitation.invited_by;
  if not found then
    insert into public.profiles (id, school_id, role)
    values (v_invitation.invited_by, v_invitation.school_id, 'Teacher');
  end if;

  update public.profiles
  set role = 'Major Admin', school_id = v_invitation.school_id, updated_at = now()
  where id = auth.uid();
  if not found then
    insert into public.profiles (id, school_id, role)
    values (auth.uid(), v_invitation.school_id, 'Major Admin');
  end if;

  update public.user_profiles
  set role = 'teacher', updated_at = now()
  where id = v_invitation.invited_by;
  update public.user_profiles
  set role = 'school_admin', updated_at = now()
  where id = auth.uid();

  update public.staff
  set role = 'Teacher', status = 'active'
  where school_id = v_invitation.school_id
    and user_id = v_invitation.invited_by;
  if not found then
    select id into v_previous_staff_id
    from public.staff
    where school_id = v_invitation.school_id
      and user_id is null
      and lower(email) = v_previous_email
    limit 1
    for update;

    if v_previous_staff_id is not null then
      update public.staff
      set user_id = v_invitation.invited_by, role = 'Teacher', status = 'active'
      where id = v_previous_staff_id;
    else
      insert into public.staff (
        school_id, staff_id, full_name, role, phone, email, status, user_id
      )
      values (
        v_invitation.school_id,
        'SUCCESSION-' || replace(v_invitation.invited_by::text, '-', ''),
        v_previous_name,
        'Teacher',
        null,
        v_previous_email,
        'active',
        v_invitation.invited_by
      );
    end if;
  end if;

  update public.staff
  set role = 'Major Admin', status = 'active'
  where school_id = v_invitation.school_id
    and user_id = auth.uid();

  update public.schools
  set owner_id = auth.uid(),
      admin_name = v_new_name,
      admin_email = v_new_email
  where id = v_invitation.school_id;

  update public.school_admin_transfer_invitations
  set status = 'accepted', responded_at = now()
  where id = v_invitation.id;

  insert into public.school_admin_transfer_history (
    school_id, invitation_id, previous_admin_id, previous_admin_name,
    previous_admin_email, new_admin_id, new_admin_name, new_admin_email
  )
  values (
    v_invitation.school_id, v_invitation.id, v_invitation.invited_by,
    v_previous_name, v_previous_email, auth.uid(), v_new_name, v_new_email
  )
  returning id into v_history_id;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    v_invitation.school_id, auth.uid(), 'administrator_transferred',
    'school_admin_transfer_history', v_history_id::text
  );

  return jsonb_build_object(
    'status', 'accepted',
    'school_id', v_invitation.school_id,
    'new_admin_id', auth.uid()
  );
end;
$$;

create or replace function public.decline_school_admin_transfer_invitation(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_updated integer;
  v_school_id uuid;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before declining this administrator appointment.'
      using errcode = '42501';
  end if;

  update public.school_admin_transfer_invitations
  set status = 'declined', responded_at = now()
  where id = p_invitation_id
    and invited_teacher_id = auth.uid()
    and status = 'pending'
    and expires_at > now()
  returning school_id into v_school_id;
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'This administrator invitation is not available to decline.';
  end if;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    v_school_id, auth.uid(), 'administrator_transfer_declined',
    'school_admin_transfer_invitations', p_invitation_id::text
  );
end;
$$;

create or replace function public.cancel_school_admin_transfer_invitation(
  p_school_id uuid,
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auth_time bigint;
  v_updated integer;
begin
  v_auth_time := nullif(auth.jwt() ->> 'auth_time', '')::bigint;
  if auth.uid() is null
    or v_auth_time is null
    or v_auth_time > extract(epoch from clock_timestamp())::bigint
    or extract(epoch from clock_timestamp())::bigint - v_auth_time > 300 then
    raise exception 'Reauthenticate before cancelling this administrator invitation.'
      using errcode = '42501';
  end if;
  if not public.is_school_admin(p_school_id) then
    raise exception 'School Admin access is required.' using errcode = '42501';
  end if;

  update public.school_admin_transfer_invitations
  set status = 'cancelled', responded_at = now()
  where id = p_invitation_id
    and school_id = p_school_id
    and invited_by = auth.uid()
    and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'This administrator invitation is no longer pending.';
  end if;

  insert into public.school_audit_log (
    school_id, actor_user_id, action, entity, entity_id
  )
  values (
    p_school_id, auth.uid(), 'administrator_transfer_cancelled',
    'school_admin_transfer_invitations', p_invitation_id::text
  );
end;
$$;

revoke all on function public.create_school_admin_transfer_invitation(uuid, uuid)
  from public, anon;
revoke all on function public.accept_school_admin_transfer_invitation(uuid)
  from public, anon;
revoke all on function public.decline_school_admin_transfer_invitation(uuid)
  from public, anon;
revoke all on function public.cancel_school_admin_transfer_invitation(uuid, uuid)
  from public, anon;
grant execute on function public.create_school_admin_transfer_invitation(uuid, uuid)
  to authenticated;
grant execute on function public.accept_school_admin_transfer_invitation(uuid)
  to authenticated;
grant execute on function public.decline_school_admin_transfer_invitation(uuid)
  to authenticated;
grant execute on function public.cancel_school_admin_transfer_invitation(uuid, uuid)
  to authenticated;

revoke all on function public.change_role(uuid, text)
  from public, anon, authenticated;
