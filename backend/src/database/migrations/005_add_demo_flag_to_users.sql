alter table public.users
  add column if not exists is_demo boolean not null default false;
