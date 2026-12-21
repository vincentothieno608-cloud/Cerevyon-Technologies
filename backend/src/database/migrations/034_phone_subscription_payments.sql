-- ============================================================================
-- 034_phone_subscription_payments.sql
-- Owner note (2026-04-14): "I haven't got a paybill, so I will maybe start
-- by phone for subscription."
--
-- Until a paybill/till is available, schools pay by sending M-Pesa to the
-- company's PHONE number and reporting the receipt code here:
--   1. pricing_settings gains the payment instructions the school sees
--      (payment_phone / payment_name / payment_note).
--   2. School admins may REPORT a manual (phone) payment for their own
--      school: INSERT into mpesa_transactions restricted to
--        * their own school (is_school_admin)
--        * status = 'Pending'  (only company staff can confirm)
--        * method = 'Manual'
--      Confirmed/Refunded transitions stay company-only.
--
-- Safe to re-run (add-column-if-not-exists + drop-if-exists guards).
-- ============================================================================

-- 1. Payment instructions (managed by Super Admin in Pricing Settings).
alter table public.pricing_settings
  add column if not exists payment_phone text;
alter table public.pricing_settings
  add column if not exists payment_name text not null default 'CEREVYON Technologies';
alter table public.pricing_settings
  add column if not exists payment_note text;

-- 2. School admins can report their own school's phone payments.
drop policy if exists mpesa_transactions_school_admin_report on public.mpesa_transactions;
create policy mpesa_transactions_school_admin_report
  on public.mpesa_transactions for insert to authenticated
  with check (
    public.is_school_admin(school_id)
    and status = 'Pending'
    and method = 'Manual'
  );

grant insert on public.mpesa_transactions to authenticated;

notify pgrst, 'reload schema';