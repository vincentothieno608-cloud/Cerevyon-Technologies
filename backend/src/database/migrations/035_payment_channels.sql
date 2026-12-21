-- ============================================================================
-- 035_payment_channels.sql
-- Owner note (2026-04-14): "What I can get is till or phone number, so make
-- every method to work."
--
-- Extends the subscription payment setup so a school can pay through EVERY
-- channel the company actually operates:
--   * Phone (M-Pesa to a mobile number)   -> method 'Manual'  (already live)
--   * Till (M-Pesa Goods & Services)      -> method 'Till'
--   * Paybill (when available)            -> method 'Paybill'
--
-- pricing_settings gains: till_number, paybill_number, paybill_account_note.
-- The school-admin report policy is widened from 'Manual' only to
-- ('Manual','Till','Paybill') - still restricted to the school's own rows,
-- still Pending-only. STK Push stays company-only (needs Daraja config).
--
-- Safe to re-run (add-column-if-not-exists + drop-if-exists guards).
-- ============================================================================

-- 1. Payment channels (managed by Super Admin in Pricing Settings).
alter table public.pricing_settings
  add column if not exists till_number text;
alter table public.pricing_settings
  add column if not exists paybill_number text;
alter table public.pricing_settings
  add column if not exists paybill_account_note text;

-- 2. Widen the school report policy: Manual / Till / Paybill reports only.
drop policy if exists mpesa_transactions_school_admin_report on public.mpesa_transactions;
create policy mpesa_transactions_school_admin_report
  on public.mpesa_transactions for insert to authenticated
  with check (
    public.is_school_admin(school_id)
    and status = 'Pending'
    and method in ('Manual', 'Till', 'Paybill')
  );

notify pgrst, 'reload schema';