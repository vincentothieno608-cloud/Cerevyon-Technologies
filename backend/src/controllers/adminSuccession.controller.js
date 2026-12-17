function sendError(next, error) {
  if (!error) return
  const status =
    error.code === '42501'
      ? 403
      : ['P0001', '23514'].includes(error.code)
        ? 400
        : error.code === '23505'
          ? 409
          : undefined
  const message =
    error.code === '23505'
      ? 'A pending administrator invitation already exists for this school.'
      : error.message
  next(status ? Object.assign(new Error(message), error, { status, message }) : error)
}

exports.teachers = async (req, res, next) => {
  try {
    const { data: memberships, error: membershipError } = await req.supabase
      .from('school_memberships')
      .select('user_id')
      .eq('school_id', req.school_id)
      .eq('role', 'teacher')
      .eq('status', 'approved')
    if (membershipError) return sendError(next, membershipError)

    const userIds = (memberships || []).map((membership) => membership.user_id)
    if (!userIds.length) return res.json({ success: true, data: [] })

    const { data, error } = await req.supabase
      .from('staff')
      .select('user_id, full_name, email, staff_id')
      .eq('school_id', req.school_id)
      .eq('role', 'Teacher')
      .eq('status', 'active')
      .in('user_id', userIds)
      .order('full_name')
    if (error) return sendError(next, error)
    res.json({ success: true, data: data || [] })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.invitations = async (req, res, next) => {
  try {
    let query = req.supabase
      .from('school_admin_transfer_invitations')
      .select(
        'id, school_id, invited_teacher_id, invited_by, status, created_at, expires_at, schools(name)',
      )
      .eq('school_id', req.school_id)
      .order('created_at', { ascending: false })

    if (req.user.role === 'teacher') {
      query = query
        .eq('invited_teacher_id', req.user.id)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString())
    }

    const { data, error } = await query
    if (error) return sendError(next, error)
    const invitations = data || []
    if (!invitations.length) return res.json({ success: true, data: [] })

    const { data: staff, error: staffError } = await req.supabase
      .from('staff')
      .select('user_id, full_name, email')
      .eq('school_id', req.school_id)
      .in(
        'user_id',
        invitations.map((invitation) => invitation.invited_teacher_id),
      )
    if (staffError) return sendError(next, staffError)
    const staffByUserId = new Map((staff || []).map((member) => [member.user_id, member]))
    res.json({
      success: true,
      data: invitations.map((invitation) => ({
        ...invitation,
        teacher: staffByUserId.get(invitation.invited_teacher_id) || null,
      })),
    })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.myInvitations = async (req, res, next) => {
  try {
    const { data, error } = await req.supabase
      .from('school_admin_transfer_invitations')
      .select('id, school_id, invited_by, created_at, expires_at, schools(name)')
      .eq('invited_teacher_id', req.user.id)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    if (error) return sendError(next, error)
    res.json({ success: true, data: data || [] })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.invite = async (req, res, next) => {
  try {
    const teacherUserId = req.body?.teacherUserId
    if (typeof teacherUserId !== 'string' || !teacherUserId) {
      return res.status(400).json({ error: 'Select an approved teacher account.' })
    }
    const { data, error } = await req.supabase.rpc('create_school_admin_transfer_invitation', {
      p_school_id: req.school_id,
      p_teacher_user_id: teacherUserId,
    })
    if (error) return sendError(next, error)
    res.status(201).json({ success: true, data })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.accept = async (req, res, next) => {
  try {
    const { data, error } = await req.supabase.rpc('accept_school_admin_transfer_invitation', {
      p_invitation_id: req.params.id,
    })
    if (error) return sendError(next, error)
    if (data?.status === 'expired') {
      return res.status(410).json({ error: 'This administrator invitation has expired.' })
    }
    res.json({ success: true, data })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.decline = async (req, res, next) => {
  try {
    const { error } = await req.supabase.rpc('decline_school_admin_transfer_invitation', {
      p_invitation_id: req.params.id,
    })
    if (error) return sendError(next, error)
    res.json({ success: true })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.cancel = async (req, res, next) => {
  try {
    const { error } = await req.supabase.rpc('cancel_school_admin_transfer_invitation', {
      p_school_id: req.school_id,
      p_invitation_id: req.params.id,
    })
    if (error) return sendError(next, error)
    res.json({ success: true })
  } catch (error) {
    return sendError(next, error)
  }
}

exports.history = async (req, res, next) => {
  try {
    const { data, error } = await req.supabase
      .from('school_admin_transfer_history')
      .select(
        'id, previous_admin_name, previous_admin_email, new_admin_name, new_admin_email, transferred_at',
      )
      .eq('school_id', req.school_id)
      .order('transferred_at', { ascending: false })
    if (error) return sendError(next, error)
    res.json({ success: true, data: data || [] })
  } catch (error) {
    return sendError(next, error)
  }
}
