-- ============================================================================
-- 033_subscription_visibility.sql
-- Owner request (2026-04-14): Administration needs a page where the school
-- admin can view their subscription plan and related items.
--
-- The billing tables (subscriptions, mpesa_transactions, pricing_settings,
-- support_tickets) had RLS enabled but ZERO policies - only the backend
-- service role could reach them. This migration gives School Admins a
-- STRICTLY OWN-SCHOOL view:
--   * subscriptions          - read their own school's subscription
--   * mpesa_transactions     - read their own school's payment history
--   * pricing_settings       - read the platform rate card (global info)
--   * support_tickets        - read + raise their own school's tickets
-- Company-side management stays with the backend (service role) - no write
-- access is granted to school admins on billing records.
--
-- Safe to re-run (drop-if-exists + create / create-or-replace).
-- ============================================================================

-- 1. subscriptions: own-school read only.
drop policy if exists subscription_school_admin_read on public.subscriptions;
create policy subscription_school_admin_read
  on public.subscriptions for select to authenticated
  using (public.is_school_admin(school_id));

-- 2. mpesa_transactions: own-school payment history, read only.
drop policy if exists mpesa_transactions_school_admin_read on public.mpesa_transactions;
create policy mpesa_transactions_school_admin_read
  on public.mpesa_transactions for select to authenticated
  using (public.is_school_admin(school_id));

-- 3. pricing_settings: the platform rate card is readable by signed-in users
--    (schools need to see the current plan rate). No writes here - the
--    company manages pricing.
drop policy if exists pricing_settings_authenticated_read on public.pricing_settings;
create policy pricing_settings_authenticated_read
  on public.pricing_settings for select to authenticated
  using (true);

-- 4. support_tickets: own-school read + create. Status changes stay with the
--    company side.
drop policy if exists support_tickets_school_admin_read on public.support_tickets;
create policy support_tickets_school_admin_read
  on public.support_tickets for select to authenticated
  using (public.is_school_admin(school_id));

drop policy if exists support_tickets_school_admin_create on public.support_tickets;
create policy support_tickets_school_admin_create
  on public.support_tickets for insert to authenticated
  with check (public.is_school_admin(school_id));

-- 5. Table-level grants (RLS policies alone are not enough).
grant select on public.subscriptions to authenticated;
grant select on public.mpesa_transactions to authenticated;
grant select on public.pricing_settings to authenticated;
grant select, insert on public.support_tickets to authenticated;

revoke all on public.subscriptions from anon;
revoke all on public.mpesa_transactions from anon;
revoke all on public.pricing_settings from anon;
revoke all on public.support_tickets from anon;

notify pgrst, 'reload schema';