const { supabase } = require('../../config/supabase')
exports.list = async () => {
  const { data, error } = await supabase
    .from('company_staff')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.findByEmail = async (email) => {
  const { data, error } = await supabase
    .from('company_staff')
    .select('*')
    .eq('email', email)
    .maybeSingle()
  if (error) throw error
  return data
}
exports.create = async (p) => {
  const { data, error } = await supabase.from('company_staff').insert([p]).select().single()
  if (error) throw error
  return data
}
exports.update = async (id, p) => {
  const { data, error } = await supabase
    .from('company_staff')
    .update(p)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}
exports.delete = async (id) => {
  const { error } = await supabase.from('company_staff').delete().eq('id', id)
  if (error) throw error
}
exports.auditList = async () => {
  const { data, error } = await supabase
    .from('company_audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data
}
exports.auditAdd = async (p) => {
  const { error } = await supabase.from('company_audit_log').insert([p])
  if (error) throw error
}
