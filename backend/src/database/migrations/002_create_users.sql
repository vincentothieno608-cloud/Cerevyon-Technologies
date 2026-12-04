create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'student'
    check (role in ('student', 'teacher', 'parent', 'admin')),
  reset_token text,
  reset_token_expires timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_full_name_not_blank check (char_length(btrim(full_name)) > 0),
  constraint users_email_not_blank check (char_length(btrim(email)) > 0)
);

create unique index if not exists users_email_lower_idx
  on public.users (lower(email));

create or replace function public.update_users_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.update_users_updated_at();

-- The backend service-role client bypasses RLS; ordinary API roles cannot read password hashes.
alter table public.users enable row level security;
