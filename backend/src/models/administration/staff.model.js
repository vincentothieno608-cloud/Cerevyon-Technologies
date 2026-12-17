const { supabase } = require('../../config/supabase')
exports.create = async (p) => {
  const { data, error } = await supabase.rpc('register_staff', {
    p_full_name: p.full_name,
    p_role: p.role,
    p_phone: p.phone,
    p_email: p.email || null,
    p_subject_ids: p.subject_ids || [],
  })
  if (error) throw error
  return data
}
exports.list = async (schoolId) => {
  const { data, error } = await supabase
    .from('staff')
    .select('*, staff_subjects(subjects(name))')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.createAssignment = async (schoolId, p) => {
  const { data, error } = await supabase
    .from('teaching_assignments')
    .insert([{ school_id: schoolId, ...p }])
    .select()
    .single()
  if (error) throw error
  return data
}
exports.deleteAssignment = async (schoolId, id) => {
  const { error } = await supabase
    .from('teaching_assignments')
    .delete()
    .eq('id', id)
    .eq('school_id', schoolId)
  if (error) throw error
}
exports.listAssignments = async (schoolId) => {
  const { data, error } = await supabase
    .from('teaching_assignments')
    .select('*, staff(full_name,role), subjects(name), classes(name), streams(name)')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
