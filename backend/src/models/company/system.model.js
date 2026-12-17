const { supabase } = require('../../config/supabase')
exports.flags = async () => {
  const { data, error } = await supabase.from('company_flags').select('*').order('key')
  if (error) throw error
  return data
}
exports.setFlag = async (key, on) => {
  const { data, error } = await supabase
    .from('company_flags')
    .upsert({ key, enabled: on })
    .select()
    .single()
  if (error) throw error
  return data
}
