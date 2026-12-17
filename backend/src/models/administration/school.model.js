const { supabase } = require('../../config/supabase')
exports.get = async (schoolId) => {
  const { data, error } = await supabase
    .from('schools')
    .select('*, school_settings(*)')
    .eq('id', schoolId)
    .single()
  if (error) throw error
  return data
}
exports.update = async (schoolId, { name, county, motto, phone, email, address }) => {
  const { data, error } = await supabase
    .from('schools')
    .update({ name, county, motto, phone, email, address })
    .eq('id', schoolId)
    .select()
    .single()
  if (error) throw error
  return data
}
exports.updateSettings = async (schoolId, payload) => {
  const { data, error } = await supabase
    .from('school_settings')
    .update(payload)
    .eq('school_id', schoolId)
    .select()
    .single()
  if (error) throw error
  return data
}
