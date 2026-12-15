alter table public.schools
  add column if not exists registration_number text,
  add column if not exists school_type text,
  add column if not exists location text,
  add column if not exists plan text not null default 'Standard',
  add column if not exists status text not null default 'Active';

alter table public.schools
  alter column owner_id drop not null;

create unique index if not exists schools_code_unique_idx
  on public.schools (upper(code))
  where code is not null;

create unique index if not exists schools_registration_number_unique_idx
  on public.schools (lower(btrim(registration_number)))
  where registration_number is not null;

create table if not exists public.school_admin_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  invited_email text not null,
  invited_name text not null,
  invited_by uuid references auth.users(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'failed')),
  created_at timestamptz not null default now(),
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz
);

create unique index if not exists school_admin_invites_pending_email_idx
  on public.school_admin_invitations (school_id, lower(invited_email))
  where status = 'pending';

alter table public.school_admin_invitations enable row level security;
revoke all on public.school_admin_invitations from anon, authenticated;
