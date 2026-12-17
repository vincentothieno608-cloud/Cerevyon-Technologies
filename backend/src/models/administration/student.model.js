const { supabase } = require('../../config/supabase')
exports.create = async (p) => {
  const { data, error } = await supabase.rpc('register_student', {
    p_full_name: p.full_name,
    p_grade: p.grade,
    p_stream_name: p.stream,
    p_pathway: p.pathway,
    p_parent_name: p.parent_name,
    p_relationship: p.relationship,
    p_parent_phone: p.parent_phone,
  })
  if (error) throw error
  return data
}
exports.list = async (schoolId, { search = '', page = 1 } = {}) => {
  let q = supabase
    .from('students')
    .select('*, classes(name,grade), streams(name), student_parents(parents(full_name,phone))')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
  if (search) q = q.or(`full_name.ilike.%${search}%,adm_no.ilike.%${search}%`)
  const { data, error } = await q.range((page - 1) * 8, page * 8 - 1)
  if (error) throw error
  return data
}
