-- ============================================================================
-- 036_brain_assistant.sql
-- Cerevyon Brain — platform-wide AI assistant conversation storage.
--
-- brain_chats keeps the assistant conversation per user (own rows only,
-- RLS-enforced). Used by the backend to persist exchanges and by the
-- frontend if it ever reloads history.
--
-- Safe to re-run (create-if-not-exists + drop-if-exists guards).
-- ============================================================================

create table if not exists public.brain_chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'assistant')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists brain_chats_user_idx
  on public.brain_chats (user_id, created_at desc);

alter table public.brain_chats enable row level security;

drop policy if exists brain_chats_own_read on public.brain_chats;
create policy brain_chats_own_read
  on public.brain_chats for select to authenticated
  using (user_id = auth.uid());

drop policy if exists brain_chats_own_insert on public.brain_chats;
create policy brain_chats_own_insert
  on public.brain_chats for insert to authenticated
  with check (user_id = auth.uid());

grant select, insert on public.brain_chats to authenticated;
revoke all on public.brain_chats from anon;

notify pgrst, 'reload schema';