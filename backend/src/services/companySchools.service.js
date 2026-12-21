const m = require('../models/company/school.model')
const team = require('../models/company/team.model')
const { supabase } = require('../config/supabase')
const { env } = require('../config/environment')
const { generateCode } = require('../utils/codeGen')

exports.list = () => m.list()
exports.detail = (id) => m.get(id)
exports.create = async (p) => {
  const code = generateCode()
  const created = await m.create({
    name: p.name.trim(),
    registration_number: p.registrationNumber.trim(),
    school_type: p.schoolType,
    county: p.county.trim(),
    location: p.location.trim(),
    plan: p.plan || 'Standard',
    email: p.email || null,
    phone: p.phone || null,
    admin_name: p.admin.trim(),
    admin_email: p.adminEmail.trim().toLowerCase(),
    learners: p.learners || 0,
    status: 'Active',
    code,
  })
  const { data: invitation, error: invitationError } = await supabase
    .from('school_admin_invitations')
    .insert({
      school_id: created.id,
      invited_email: p.adminEmail.trim().toLowerCase(),
      invited_name: p.admin.trim(),
      invited_by: p.staffId,
    })
    .select('id')
    .single()
  if (invitationError) {
    await team.auditAdd({
      staff_name: p.staffName,
      action: `Created ${p.name} (${code}); invitation record failed`,
    })
    return {
      ...created,
      invitation_sent: false,
      invitation_error: `Invitation could not be recorded: ${invitationError.message}`,
    }
  }

  const { data: inviteData, error } = await supabase.auth.admin.inviteUserByEmail(
    p.adminEmail.trim().toLowerCase(),
    {
      data: { full_name: p.admin.trim() },
      redirectTo: `${env.FRONTEND_URL.replace(/\/$/, '')}/school-admin/invitation`,
    },
  )
  if (error || !inviteData?.user) {
    const { error: updateError } = await supabase
      .from('school_admin_invitations')
      .update({ status: 'failed' })
      .eq('id', invitation.id)
    const inviteMessage = error?.message || 'Supabase Auth did not return an invited user.'
    const detail = updateError
      ? `${inviteMessage}; invitation status update failed: ${updateError.message}`
      : inviteMessage
    await team.auditAdd({
      staff_name: p.staffName,
      action: `Created ${p.name} (${code}); invitation email failed`,
    })
    return {
      ...created,
      invitation_sent: false,
      invitation_error: `Invitation email could not be sent: ${detail}`,
    }
  }
  await team.auditAdd({
    staff_name: p.staffName,
    action: `Created ${p.name} (${code}) and invited School Admin ${p.adminEmail}`,
  })
  return { ...created, invitation_sent: true }
}
exports.bulk = async ({ staffId, staffName, rows }) => {
  const created = []
  const list = rows || []
  const seenRegistrationNumbers = new Set()
  for (const row of list) {
    if (
      !row.name ||
      !row.registrationNumber ||
      !row.schoolType ||
      !row.county ||
      !row.location ||
      !row.email ||
      !row.phone ||
      !row.admin ||
      !row.adminEmail
    ) {
      throw new Error(
        'Every bulk school must include school details, contact information, and School Admin name and email.',
      )
    }
    if (
      !['Primary', 'Secondary', 'Junior School', 'Senior School', 'Other'].includes(
        row.schoolType,
      ) ||
      !['Standard', 'Premium'].includes(row.plan) ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email) ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.adminEmail) ||
      String(row.phone).replace(/[^0-9]/g, '').length < 9
    ) {
      throw new Error('A bulk school has an invalid type, plan, email address, or phone number.')
    }
    const registrationNumber = row.registrationNumber.trim().toLowerCase()
    if (seenRegistrationNumbers.has(registrationNumber)) {
      throw new Error(`Duplicate registration number in bulk upload: ${row.registrationNumber}`)
    }
    seenRegistrationNumbers.add(registrationNumber)
  }
  for (const row of list) {
    try {
      created.push(await exports.create({ ...row, staffId, staffName }))
    } catch (error) {
      throw new Error(
        `Bulk creation stopped after ${created.length} school(s). Refresh the school list before retrying. ${error.message}`,
      )
    }
  }
  return created
}
exports.changePlan = async ({ staffName, id, plan }) => {
  const d = await m.update(id, { plan })
  await team.auditAdd({ staff_name: staffName, action: `Changed plan for ${d.name} to ${plan}` })
  return d
}
exports.toggleStatus = async ({ staffName, id }) => {
  const cur = await m.get(id)
  const d = await m.update(id, { status: cur.status === 'Active' ? 'Suspended' : 'Active' })
  await team.auditAdd({ staff_name: staffName, action: `${d.status} ${d.name}` })
  return d
}
exports.resetPassword = async ({ staffId, staffName, id }) => {
  const school = await m.get(id)
  const { data: existing, error: lookupError } = await supabase
    .from('school_admin_invitations')
    .select('id,status')
    .eq('school_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (lookupError) throw lookupError
  if (existing?.status === 'accepted') {
    // Admin already set up their account - resend a password reset link
    // instead of a new invitation.
    const { error } = await supabase.auth.resetPasswordForEmail(
      school.admin_email.toLowerCase(),
      {
        redirectTo: `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password`,
      },
    )
    if (error) throw new Error(`Could not send the password reset email: ${error.message}`)
    await team.auditAdd({
      staff_name: staffName,
      action: `Sent password reset email for ${school.name} School Admin to ${school.admin_email}`,
    })
    return {
      message: `The School Admin has already accepted. A password reset email was sent to ${school.admin_email}.`,
    }
  }
  let invitationId = existing?.id
  if (existing) {
    const { error } = await supabase
      .from('school_admin_invitations')
      .update({
        status: 'pending',
        invited_email: school.admin_email.toLowerCase(),
        invited_name: school.admin_name,
      })
      .eq('id', existing.id)
    if (error) throw error
  } else {
    const { data, error } = await supabase
      .from('school_admin_invitations')
      .insert({
        school_id: id,
        invited_email: school.admin_email.toLowerCase(),
        invited_name: school.admin_name,
        invited_by: staffId,
      })
      .select('id')
      .single()
    if (error) throw error
    invitationId = data.id
  }
  const redirectTo = `${env.FRONTEND_URL.replace(/\/$/, '')}/school-admin/invitation`
  const inviteResult = await supabase.auth.admin.inviteUserByEmail(
    school.admin_email.toLowerCase(),
    {
      data: { full_name: school.admin_name },
      redirectTo,
    },
  )
  if (inviteResult.error || !inviteResult.data?.user) {
    const inviteMessage =
      inviteResult.error?.message || 'Supabase Auth did not return an invited user.'
    const { error } = await supabase.auth.resetPasswordForEmail(school.admin_email.toLowerCase(), {
      redirectTo,
    })
    if (error) {
      const { error: updateError } = await supabase
        .from('school_admin_invitations')
        .update({ status: 'failed' })
        .eq('id', invitationId)
      const detail = updateError
        ? `${error.message}; invitation status update failed: ${updateError.message}`
        : error.message
      throw new Error(
        `Could not resend the School Admin invitation: ${inviteMessage}; password setup email also failed: ${detail}`,
      )
    }
  }
  await team.auditAdd({
    staff_name: staffName,
    action: `Resent School Admin invitation for ${school.name} to ${school.admin_email}`,
  })
  return { message: `A School Admin setup email was sent to ${school.admin_email}.` }
}
