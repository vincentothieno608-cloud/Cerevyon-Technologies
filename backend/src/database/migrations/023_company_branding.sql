insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'company-branding',
  'company-branding',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.company_branding (
  singleton boolean primary key default true check (singleton),
  logo_url text,
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.company_branding enable row level security;
revoke all on table public.company_branding from public, anon, authenticated;
grant select, insert, update on table public.company_branding to service_role;
