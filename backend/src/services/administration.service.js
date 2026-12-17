function userDatabase(p) {
  if (!p.supabase)
    throw Object.assign(new Error('An authenticated school session is required.'), { status: 401 })
  return p.supabase
}

async function ownedSchool(schoolId, userId, database) {
  if (!schoolId && userId) {
    const { data, error } = await database
      .from('schools')
      .select('id')
      .eq('owner_id', userId)
      .maybeSingle()
    if (error) throw error
    schoolId = data?.id
  }
  if (!schoolId) throw Object.assign(new Error('A school is required.'), { status: 400 })
  return schoolId
}

async function dashboard(p) {
  const database = userDatabase(p)
  const schoolId = await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database.rpc('admin_dashboard_counts', { p_school_id: schoolId })
  if (error) throw error
  return data
}
async function registerStudent(p) {
  const database = userDatabase(p)
  await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database.rpc('register_student', {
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
async function registerStaff(p) {
  const database = userDatabase(p)
  await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database.rpc('register_staff', {
    p_full_name: p.full_name,
    p_role: p.role,
    p_phone: p.phone,
    p_email: p.email || null,
    p_subject_ids: p.subject_ids || [],
  })
  if (error) throw error
  return data
}
async function moveLearners(p) {
  const database = userDatabase(p)
  await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database.rpc('move_learners', {
    p_from_class: p.fromClass,
    p_from_stream: p.fromStream,
    p_to_class: p.toClass,
    p_to_stream: p.toStream,
  })
  if (error) throw error
  return data
}
async function setClassStreams(p) {
  const database = userDatabase(p)
  await ownedSchool(p.schoolId, p.userId, database)
  const { error } = await database.rpc('set_class_streams', {
    p_class_id: p.classId,
    p_stream_ids: p.streamIds,
  })
  if (error) throw error
  return true
}
async function getSchool(p) {
  const database = userDatabase(p)
  const schoolId = await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database
    .from('schools')
    .select('*, school_settings(*)')
    .eq('id', schoolId)
    .single()
  if (error) throw error
  return data
}
async function updateSchool(p) {
  const database = userDatabase(p)
  const schoolId = await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database
    .from('schools')
    .update({
      name: p.name,
      county: p.county,
      motto: p.motto,
      phone: p.phone,
      email: p.email,
      address: p.address,
    })
    .eq('id', schoolId)
    .select()
    .single()
  if (error) throw error
  return data
}
async function updateSettings(p) {
  const database = userDatabase(p)
  const schoolId = await ownedSchool(p.schoolId, p.userId, database)
  const { data, error } = await database
    .from('school_settings')
    .update({
      term: p.term,
      academic_year: p.academic_year,
      grading_system: p.grading_system,
      rubric_enabled: p.rubric_enabled,
    })
    .eq('school_id', schoolId)
    .select()
    .single()
  if (error) throw error
  return data
}

module.exports = {
  dashboard,
  registerStudent,
  registerStaff,
  moveLearners,
  setClassStreams,
  getSchool,
  updateSchool,
  updateSettings,
}
