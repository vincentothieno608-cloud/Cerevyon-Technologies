import { supabase } from './supabaseClient'
export const getDashboard = async () => {
  const { data: counts, error: e1 } = await supabase.rpc('admin_dashboard_counts')
  const { data: activity, error: e2 } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10)
  if (e2 && !['42P01', 'PGRST205'].includes(e2.code)) throw e2
  if (e1) {
    const [students, staff, parents, classes, streams] = await Promise.all([
      supabase.from('students').select('*', { count: 'exact', head: true }),
      supabase.from('staff').select('*', { count: 'exact', head: true }),
      supabase.from('parents').select('*', { count: 'exact', head: true }),
      supabase.from('classes').select('*', { count: 'exact', head: true }),
      supabase.from('streams').select('*', { count: 'exact', head: true }),
    ])
    const countError = [students, staff, parents, classes, streams].find((r) => r.error)
    if (countError) throw countError.error
    return {
      counts: {
        students: students.count || 0,
        staff: staff.count || 0,
        parents: parents.count || 0,
        classes: classes.count || 0,
        streams: streams.count || 0,
      },
      activity: activity || [],
    }
  }
  return { counts: counts?.[0] || counts, activity: activity || [] }
}
export const getStudents = async ({
  search = '',
  grade = '',
  stream = '',
  pathway = '',
  page = 1,
  perPage = 8,
} = {}) => {
  let q = supabase
    .from('students')
    .select(
      '*, classes(name,grade), streams(name), student_parents(parents(full_name,phone,relationship))',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
  if (search) q = q.or(`full_name.ilike.%${search}%,adm_no.ilike.%${search}%`)
  if (pathway) q = q.eq('pathway', pathway)
  const { data, error, count } = await q.range((page - 1) * perPage, page * perPage - 1)
  if (error) throw error
  let filtered = data || []
  if (grade) filtered = filtered.filter((s) => s.classes?.grade === grade)
  if (stream) filtered = filtered.filter((s) => s.streams?.name === stream)
  return { data: filtered, total: count || filtered.length }
}
export const registerStudent = async (p) => {
  if (String(p.parent_phone || '').replace(/[^0-9]/g, '').length < 9)
    throw new Error('Parent phone must be at least 9 digits')
  const { data, error } = await supabase.rpc('register_student', {
    p_full_name: p.full_name,
    p_grade: p.grade,
    p_stream_name: p.stream,
    p_pathway: p.pathway,
    p_parent_name: p.parent_name,
    p_relationship: p.relationship,
    p_parent_phone: p.parent_phone,
    // Optional: first admission number typed by the admin; the database
    // continues the queue from it for subsequent registrations.
    p_adm_no: p.adm_no && String(p.adm_no).trim() ? String(p.adm_no).trim() : null,
  })
  if (error) throw error
  return data
}
export const getStaff = async () => {
  const { data, error } = await supabase
    .from('staff')
    .select('*, staff_subjects(subjects(name))')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}
export const registerStaff = async (p) => {
  // Phase 2: non-teaching staff are registered with a job title (area of
  // work) instead of a system role + subjects.
  if (p.category === 'non-teaching') {
    if (!p.job_title?.trim()) throw new Error('A non-teaching staff member needs a job title')
    const { data, error } = await supabase.rpc('register_non_teaching_staff', {
      p_full_name: p.full_name,
      p_phone: p.phone,
      p_email: p.email || null,
      p_job_title: p.job_title.trim(),
    })
    if (error) throw error
    return data
  }
  if (p.role === 'Teacher' && (!p.subject_ids || !p.subject_ids.length))
    throw new Error('A teacher must have at least one subject')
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
export const getParents = async () => {
  const { data, error } = await supabase
    .from('parents')
    .select('*, student_parents(students(full_name, adm_no))')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}
export const getClasses = async () => {
  const { data, error } = await supabase
    .from('classes')
    .select('*, class_streams(*, streams(name))')
    .order('grade')
  if (error) throw error
  return data || []
}
export const getStreams = async () => {
  const { data, error } = await supabase.from('streams').select('*').order('name')
  if (error) throw error
  return data || []
}
export const getSubjects = async () => {
  const { data, error } = await supabase.from('subjects').select('*').order('name')
  if (error) throw error
  return data || []
}
export const createSubject = async (name) => {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (schoolError) throw schoolError
  if (!school) throw new Error('No school is associated with this account.')
  const { data, error } = await supabase
    .from('subjects')
    .insert([{ school_id: school.id, name }])
    .select()
    .single()
  if (error) throw error
  return data
}
export const deleteSubject = async (id) => {
  const { error } = await supabase.from('subjects').delete().eq('id', id)
  if (error) throw error
  return true
}
export const setClassStreams = async (classId, streamIds) => {
  const { error } = await supabase.rpc('set_class_streams', {
    p_class_id: classId,
    p_stream_ids: streamIds,
  })
  if (error) throw error
}
export const moveLearners = async (fromClass, fromStream, toClass, toStream) => {
  const { data, error } = await supabase.rpc('move_learners', {
    p_from_class: fromClass,
    p_from_stream: fromStream,
    p_to_class: toClass,
    p_to_stream: toStream,
  })
  if (error) throw error
  return data
}
export const getAssignments = async () => {
  const { data, error } = await supabase
    .from('teaching_assignments')
    .select('*, staff(full_name,role), subjects(name), classes(name), streams(name)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}
export const createAssignment = async (payload, existing = []) => {
  const dup = existing.find(
    (a) =>
      a.staff_id === payload.staff_id &&
      a.subject_id === payload.subject_id &&
      a.class_id === payload.class_id &&
      a.stream_id === payload.stream_id,
  )
  if (dup) throw new Error('Already assigned')
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (schoolError) throw schoolError
  if (!school) throw new Error('No school is associated with this account.')
  const { data, error } = await supabase
    .from('teaching_assignments')
    .insert([{ school_id: school.id, ...payload }])
    .select()
    .single()
  if (error) throw error
  return data
}
export const deleteAssignment = async (id) => {
  const { error } = await supabase.from('teaching_assignments').delete().eq('id', id)
  if (error) throw error
  return true
}
export const getSchool = async () => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) throw new Error('Sign in before accessing administration.')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) throw profileError

  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select('*, school_settings(*)')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (schoolError) throw schoolError
  if (!school) throw new Error('No school is associated with this account.')

  const role =
    school.owner_id === user.id
      ? 'Major Admin'
      : profile?.role === 'admin'
        ? 'Major Admin'
        : profile?.role === 'school_admin'
          ? 'Major Admin'
          : profile?.role === 'principal'
            ? 'Principal'
            : profile?.role === 'deputy'
              ? 'Deputy'
              : profile?.role === 'teacher'
                ? 'Teacher'
                : 'Student'
  return { ...school, role }
}
export const updateSchool = async (id, payload) => {
  const { name, county, motto, phone, email, address } = payload
  const { error } = await supabase
    .from('schools')
    .update({ name, county, motto, phone, email, address })
    .eq('id', id)
  if (error) throw error
}
export const updateSettings = async (schoolId, payload) => {
  const { error } = await supabase.from('school_settings').update(payload).eq('school_id', schoolId)
  if (error) throw error
}
