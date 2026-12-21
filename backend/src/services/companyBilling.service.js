const m = require('../models/company/billing.model')
const team = require('../models/company/team.model')
const pricing = require('../models/company/pricing.model')
const { supabase } = require('../config/supabase')
const { calculateTotal } = require('../utils/pricing')

exports.subs = async () => {
  const [subscriptions, currentPricing] = await Promise.all([m.subs(), pricing.get()])
  return subscriptions.map((subscription) => {
    const learners = subscription.schools?.learners || 0
    return {
      ...subscription,
      learners,
      total: calculateTotal(learners, currentPricing.rate),
    }
  })
}
exports.mpesaList = () => m.mpesaList()

exports.record = async ({
  staffName,
  code,
  schoolId,
  school,
  phone,
  amount,
  method = 'Manual',
  status = 'Confirmed',
}) => {
  const transactionCode = code || `QK${Math.random().toString(36).slice(2, 10).toUpperCase()}`
  const created = await m.createMpesa({
    code: transactionCode,
    school_id: schoolId,
    school_name: school,
    phone,
    amount: parseInt(amount, 10),
    method,
    status,
  })
  await team.auditAdd({
    staff_name: staffName,
    action: `Recorded M-Pesa ${transactionCode} for KES ${amount}`,
  })
  return created
}

exports.stk = async ({ staffName, phone, amount, accountReference }) => {
  const code = `QK${Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, '0')}`
  const created = await m.createMpesa({
    code,
    phone,
    amount: parseInt(amount, 10),
    method: 'STK Push',
    status: 'Pending',
    reference: accountReference || null,
  })
  await team.auditAdd({
    staff_name: staffName,
    action: `Started STK Push ${code} for ${accountReference || 'invoice'} - KES ${amount}`,
  })
  return {
    ...created,
    phone,
    amount: parseInt(amount, 10),
    accountReference,
  }
}

exports.refund = async ({ staffName, code }) => {
  const existing = await m.findByCode(code)
  if (!existing) throw new Error('M-Pesa transaction not found.')
  if (existing.status !== 'Confirmed')
    throw new Error('Only confirmed M-Pesa transactions can be marked refunded.')
  const updated = await m.updateMpesa(code, { status: 'Refunded' })
  await team.auditAdd({
    staff_name: staffName,
    action: `Refunded M-Pesa ${code}`,
  })
  return updated
}

// Confirm a phone-reported (Manual) payment: verify it exists and is still
// Pending, mark it Confirmed, and activate the school's subscription for one
// term (~120 days) from confirmation. Company-only endpoint.
exports.confirm = async ({ staffName, code }) => {
  const existing = await m.findByCode(code)
  if (!existing) throw new Error('M-Pesa transaction not found.')
  if (existing.status !== 'Pending')
    throw new Error('Only pending transactions can be confirmed.')
  const updated = await m.updateMpesa(code, { status: 'Confirmed' })

  if (updated.school_id) {
    const due = new Date()
    due.setDate(due.getDate() + 120) // approx. one school term
    const { data: latestSub } = await supabase
      .from('subscriptions')
      .select('plan')
      .eq('school_id', updated.school_id)
      .order('created_at', { ascending: false })
      .limit(1)
    const { error: subError } = await supabase.from('subscriptions').insert({
      school_id: updated.school_id,
      plan: latestSub?.[0]?.plan || 'Standard',
      status: 'Paid',
      due_date: due.toISOString().slice(0, 10),
    })
    if (subError) throw subError
  }

  await team.auditAdd({
    staff_name: staffName,
    action: `Confirmed M-Pesa ${code} - subscription activated for one term`,
  })
  return updated
}

exports.reconcile = async ({ staffName }) => {
  await team.auditAdd({
    staff_name: staffName,
    action: 'Ran M-Pesa reconciliation',
  })
  return { reconciled: true }
}
