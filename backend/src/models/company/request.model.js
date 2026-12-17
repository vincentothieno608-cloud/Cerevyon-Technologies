const { supabase } = require('../../config/supabase')
const normalize = (request) => ({
  ...request,
  school: request.school_name,
  contact: [request.contact_name, request.contact_email].filter(Boolean).join(' — '),
})
exports.list = async () => {
  const { data, error } = await supabase
    .from('company_school_requests')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(normalize)
}
exports.create = async (p) => {
  const { data, error } = await supabase
    .from('company_school_requests')
    .insert([
      {
        school_name: p.school_name,
        county: p.county,
        contact_name: p.contact_name,
        contact_email: p.contact_email,
        message: p.message,
        status: 'Pending',
      },
    ])
    .select()
    .single()
  if (error) throw error
  return normalize(data)
}
exports.update = async (id, p) => {
  const { data, error } = await supabase
    .from('company_school_requests')
    .update(p)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return normalize(data)
}
