const { supabase } = require('../../config/supabase')
exports.list = async () => {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*, schools(name)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.update = async (id, p) => {
  const { data, error } = await supabase
    .from('support_tickets')
    .update(p)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}
