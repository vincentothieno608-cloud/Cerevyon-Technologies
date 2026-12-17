const { supabase } = require('../../config/supabase')
exports.subs = async () => {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*, schools(name,learners)')
    .order('due_date')
  if (error) throw error
  return data
}
exports.mpesaList = async () => {
  const { data, error } = await supabase
    .from('mpesa_transactions')
    .select('*, schools(name)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.findByCode = async (code) => {
  const { data, error } = await supabase
    .from('mpesa_transactions')
    .select('*')
    .eq('code', code)
    .maybeSingle()
  if (error) throw error
  return data
}
exports.createMpesa = async (p) => {
  const { data, error } = await supabase.from('mpesa_transactions').insert([p]).select().single()
  if (error) throw error
  return data
}
exports.updateMpesa = async (code, p) => {
  const { data, error } = await supabase
    .from('mpesa_transactions')
    .update(p)
    .eq('code', code)
    .select()
    .single()
  if (error) throw error
  return data
}
