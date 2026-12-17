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
  const { data, error } = await supabase
    .from('pricing_settings')
    .upsert({ id: 1, rate: p.rate, effective_from: p.effectiveFrom })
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
