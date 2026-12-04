import { supabase } from '../database/supabase.js'

async function ownedSchool(schoolId, userId) {
  if (!schoolId && userId) {
    const { data } = await supabase.from('schools').select('id').eq('owner_id', userId).maybeSingle()
    schoolId = data?.id
  }
  if (!schoolId) throw Object.assign(new Error('A school is required.'), { status: 400 })
  return schoolId
}

export async function dashboard(p) {
  const schoolId = await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.rpc('admin_dashboard_counts', { p_school_id: schoolId })
  if (error) throw error
  return data
}
export async function registerStudent(p) {
  await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.rpc('register_student', {
    p_full_name: p.full_name, p_grade: p.grade, p_stream_name: p.stream,
    p_pathway: p.pathway, p_parent_name: p.parent_name,
    p_relationship: p.relationship, p_parent_phone: p.parent_phone,
  })
  if (error) throw error
  return data
}
export async function registerStaff(p) {
  await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.rpc('register_staff', {
    p_full_name: p.full_name, p_role: p.role, p_phone: p.phone,
    p_email: p.email || null, p_subject_ids: p.subject_ids || [],
  })
  if (error) throw error
  return data
}
export async function moveLearners(p) {
  await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.rpc('move_learners', {
    p_from_class: p.fromClass, p_from_stream: p.fromStream,
    p_to_class: p.toClass, p_to_stream: p.toStream,
  })
  if (error) throw error
  return data
}
export async function setClassStreams(p) {
  await ownedSchool(p.schoolId, p.userId)
  const { error } = await supabase.rpc('set_class_streams', { p_class_id: p.classId, p_stream_ids: p.streamIds })
  if (error) throw error
  return true
}
export async function changeRole(p) {
  await ownedSchool(p.schoolId, p.userId)
  const { error } = await supabase.rpc('change_role', { p_user_id: p.userId, p_new_role: p.newRole })
  if (error) throw error
  return true
}
export async function getSchool(p) {
  const schoolId = await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.from('schools').select('*, school_settings(*)').eq('id', schoolId).single()
  if (error) throw error
  return data
}
export async function updateSchool(p) {
  const schoolId = await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.from('schools').update({
    name: p.name, county: p.county, motto: p.motto, phone: p.phone, email: p.email, address: p.address,
  }).eq('id', schoolId).select().single()
  if (error) throw error
  return data
}
export async function updateSettings(p) {
  const schoolId = await ownedSchool(p.schoolId, p.userId)
  const { data, error } = await supabase.from('school_settings').update({
    term: p.term, academic_year: p.academic_year,
    grading_system: p.grading_system, rubric_enabled: p.rubric_enabled,
  }).eq('school_id', schoolId).select().single()
  if (error) throw error
  return data
}
