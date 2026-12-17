const M = require('../models/teacher.model')

async function validateStaffLink(req, staffId) {
  const { data: staff, error: staffError } = await req.supabase
    .from('staff')
    .select('id, user_id')
    .eq('id', staffId)
    .eq('school_id', req.school_id)
    .eq('role', 'Teacher')
    .eq('status', 'active')
    .not('user_id', 'is', null)
    .maybeSingle()
  if (staffError) return { error: staffError.message }
  if (!staff) return { error: 'Select an active teacher account from this school.' }

  const { data: membership, error: membershipError } = await req.supabase
    .from('school_memberships')
    .select('user_id')
    .eq('school_id', req.school_id)
    .eq('user_id', staff.user_id)
    .eq('role', 'teacher')
    .eq('status', 'approved')
    .maybeSingle()
  if (membershipError) return { error: membershipError.message }
  if (!membership) return { error: 'The teacher account must have an approved school membership.' }
  return { staff }
}

exports.list = async (req, res) => {
  const { data, error } = await M.list(req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.staffDirectory = async (req, res) => {
  const { data: memberships, error: membershipError } = await req.supabase
    .from('school_memberships')
    .select('user_id')
    .eq('school_id', req.school_id)
    .eq('role', 'teacher')
    .eq('status', 'approved')
  if (membershipError) return res.status(400).json({ error: membershipError.message })

  const approvedUserIds = (memberships || []).map((membership) => membership.user_id)
  if (!approvedUserIds.length) return res.json([])

  const { data, error } = await req.supabase
    .from('staff')
    .select('id, staff_id, full_name, email, user_id')
    .eq('school_id', req.school_id)
    .eq('role', 'Teacher')
    .eq('status', 'active')
    .in('user_id', approvedUserIds)
    .order('full_name')
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.create = async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {}
  if (body.staff_id != null) {
    const link = await validateStaffLink(req, body.staff_id)
    if (link.error) return res.status(400).json({ error: link.error })
  }
  const { full_name, code, subjects, max_per_day, unavailable_slots, staff_id } = body
  if (!full_name || !code)
    return res.status(400).json({ error: 'Teacher name and code are required.' })
  const { data, error } = await M.create(
    {
      full_name,
      code,
      subjects: Array.isArray(subjects) ? subjects : [],
      max_per_day: max_per_day || 5,
      unavailable_slots: unavailable_slots || [],
      staff_id: staff_id || null,
      school_id: req.school_id,
    },
    req.supabase,
  )
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json(data)
}
exports.update = async (req, res) => {
  if (!req.body || !Object.prototype.hasOwnProperty.call(req.body, 'staff_id')) {
    return res.status(400).json({ error: 'A teacher account link value is required.' })
  }
  if (req.body.staff_id != null) {
    const link = await validateStaffLink(req, req.body.staff_id)
    if (link.error) return res.status(400).json({ error: link.error })
  }

  const { data, error } = await M.update(
    req.params.id,
    req.school_id,
    { staff_id: req.body.staff_id || null },
    req.supabase,
  )
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.remove = async (req, res) => {
  const { error } = await M.remove(req.params.id, req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json({ ok: true })
}
exports.allocations = async (req, res) => {
  const { data, error } = await req.supabase
    .from('timetable_allocations')
    .select('*')
    .eq('school_id', req.school_id)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.saveAllocation = async (req, res) => {
  const { teacher_id: teacherId, class_id: classId, subject_code: subjectCode } = req.body || {}
  if (!teacherId || !classId || !subjectCode) {
    return res.status(400).json({ error: 'A linked teacher, class, and subject are required.' })
  }

  const [teacherResult, classResult, subjectResult] = await Promise.all([
    req.supabase
      .from('timetable_teachers')
      .select('id, staff_id')
      .eq('id', teacherId)
      .eq('school_id', req.school_id)
      .maybeSingle(),
    req.supabase
      .from('timetable_classes')
      .select('id')
      .eq('id', classId)
      .eq('school_id', req.school_id)
      .maybeSingle(),
    req.supabase
      .from('timetable_subjects')
      .select('code')
      .eq('code', subjectCode)
      .eq('school_id', req.school_id)
      .maybeSingle(),
  ])
  const lookupError = [teacherResult, classResult, subjectResult].find((result) => result.error)
  if (lookupError) return res.status(400).json({ error: lookupError.error.message })
  if (
    !teacherResult.data ||
    !teacherResult.data.staff_id ||
    !classResult.data ||
    !subjectResult.data
  ) {
    return res
      .status(400)
      .json({
        error:
          'The teacher must be linked to an approved account, and the class and subject must belong to this school.',
      })
  }

  const { data, error } = await req.supabase
    .from('timetable_allocations')
    .upsert(
      {
        teacher_id: teacherId,
        class_id: classId,
        subject_code: subjectCode,
        school_id: req.school_id,
      },
      { onConflict: 'school_id,teacher_id,class_id,subject_code' },
    )
    .select()
    .single()
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
