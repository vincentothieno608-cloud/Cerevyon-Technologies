create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  email text,
  phone text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schools_name_not_blank check (char_length(btrim(name)) > 0)
);

create index if not exists schools_owner_id_idx on public.schools (owner_id);

create or replace function public.update_schools_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_schools_updated_at on public.schools;
create trigger trg_schools_updated_at
  before update on public.schools
  for each row execute function public.update_schools_updated_at();

alter table public.schools enable row level security;

drop policy if exists "Users can read their own schools" on public.schools;
create policy "Users can read their own schools"
  on public.schools for select
  to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can create their own schools" on public.schools;
create policy "Users can create their own schools"
  on public.schools for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can update their own schools" on public.schools;
create policy "Users can update their own schools"
  on public.schools for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can delete their own schools" on public.schools;
create policy "Users can delete their own schools"
  on public.schools for delete
  to authenticated
  using ((select auth.uid()) = owner_id);
