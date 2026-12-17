const { supabase } = require('../../config/supabase')
exports.listClasses = async (schoolId) => {
  const { data, error } = await supabase
    .from('classes')
    .select('*, class_streams(*, streams(name))')
    .eq('school_id', schoolId)
    .order('grade')
  if (error) throw error
  return data
}
exports.listStreams = async (schoolId) => {
  const { data, error } = await supabase
    .from('streams')
    .select('*')
    .eq('school_id', schoolId)
    .order('name')
  if (error) throw error
  return data
}
exports.listSubjects = async (schoolId) => {
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .eq('school_id', schoolId)
    .order('name')
  if (error) throw error
  return data
}
exports.createSubject = async (schoolId, name) => {
  const { data, error } = await supabase
    .from('subjects')
    .insert([{ school_id: schoolId, name }])
    .select()
    .single()
  if (error) throw error
  return data
}
exports.deleteSubject = async (schoolId, id) => {
  const { error } = await supabase.from('subjects').delete().eq('id', id).eq('school_id', schoolId)
  if (error) throw error
}
