const { supabase } = require('../../config/supabase')
exports.get = async () => {
  const { data, error } = await supabase
    .from('pricing_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw error
  return data || { id: 1, rate: 100, effective_from: '2026-12-09' }
}
exports.update = async (p) => {
  const row = { id: 1, rate: p.rate, effective_from: p.effectiveFrom }
  // Payment instructions (phone-based subscription payments). Only touch
  // columns the caller actually sent, so old clients never wipe them.
  if (p.paymentPhone !== undefined) row.payment_phone = p.paymentPhone || null
  if (p.paymentName !== undefined) row.payment_name = p.paymentName || 'CEREVYON Technologies'
  if (p.paymentNote !== undefined) row.payment_note = p.paymentNote || null
  if (p.tillNumber !== undefined) row.till_number = p.tillNumber || null
  if (p.paybillNumber !== undefined) row.paybill_number = p.paybillNumber || null
  if (p.paybillAccountNote !== undefined) row.paybill_account_note = p.paybillAccountNote || null
  const { data, error } = await supabase
    .from('pricing_settings')
    .upsert(row)
    .select()
    .single()
  if (error) throw error
  return data
}
exports.historyList = async () => {
  const { data, error } = await supabase
    .from('pricing_history')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.historyAdd = async (p) => {
  const { data, error } = await supabase.from('pricing_history').insert([p]).select().single()
  if (error) throw error
  return data
}
