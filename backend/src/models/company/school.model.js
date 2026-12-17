const { supabase } = require('../../config/supabase')
exports.list = async () => {
  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.get = async (id) => {
  const { data, error } = await supabase
    .from('schools')
    .select('*, mpesa_transactions(*)')
    .eq('id', id)
    .single()
  if (error) throw error
  return { ...data, payments: data.mpesa_transactions || [] }
}
exports.create = async (p) => {
  const { data, error } = await supabase.from('schools').insert([p]).select().single()
  if (error) throw error
  return data
}
exports.update = async (id, p) => {
  const { data, error } = await supabase.from('schools').update(p).eq('id', id).select().single()
  if (error) throw error
  return data
}
