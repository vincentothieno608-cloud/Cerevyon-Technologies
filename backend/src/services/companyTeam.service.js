const m = require('../models/company/team.model')
const { supabase } = require('../config/supabase')
const { env } = require('../config/environment')
const { verifyBootstrapCode } = require('../utils/companyBootstrap')
exports.access = async (email, emailConfirmedAt) => {
  if (!email) return null
  const staff = await m.findByEmail(email.toLowerCase())
  if (staff?.status === 'Invited' && emailConfirmedAt) {
    const active = await m.update(staff.id, { status: 'Active' })
    await m.auditAdd({
      staff_name: staff.name,
      action: `Activated invited company account for ${staff.email}`,
    })
    return { name: active.name, role: active.role, status: active.status }
  }
  return staff?.status === 'Active'
    ? { name: staff.name, role: staff.role, status: staff.status }
    : null
}
exports.list = () => m.list()
exports.audit = () => m.auditList()
exports.invite = async ({ staffName, name, email, role }) => {
  const normalizedEmail = email.trim().toLowerCase()
  const ex = await m.findByEmail(normalizedEmail)
  if (ex) throw new Error('This email is already on the team.')
  const d = await m.create({ name: name.trim(), email: normalizedEmail, role, status: 'Invited' })
  const { error } = await supabase.auth.admin.inviteUserByEmail(normalizedEmail, {
    data: { full_name: name.trim() },
    redirectTo: `${env.FRONTEND_URL}/company/login`,
  })
  if (error) {
    await m.delete(d.id)
    throw error
  }
  await m.auditAdd({
    staff_name: staffName,
    action: `Invited ${name} as ${role} (${normalizedEmail})`,
  })
  return d
}
exports.bootstrap = async ({ name, email, code }) => {
  if (!(await verifyBootstrapCode(code, env.COMPANY_BOOTSTRAP_CODE_HASH))) {
    const error = new Error('The company setup code is invalid or not configured.')
    error.status = 403
    throw error
  }
  const { data, error } = await supabase.rpc('reserve_company_bootstrap_slot', {
    p_name: name.trim(),
    p_email: email.trim().toLowerCase(),
  })
  if (error) {
    if (
      /owner enrollment is closed|already has a company staff account/i.test(error.message || '')
    ) {
      const conflict = new Error(error.message)
      conflict.status = 409
      throw conflict
    }
    throw error
  }
  return { registeredCount: data, limit: 1, status: 'Invited' }
}
exports.gate = async (code) => {
  if (!(await verifyBootstrapCode(code, env.COMPANY_BOOTSTRAP_CODE_HASH))) {
    const error = new Error('The company authorization code is invalid or not configured.')
    error.status = 403
    throw error
  }
  const { data, error } = await supabase
    .from('company_bootstrap_state')
    .select('registered_count')
    .eq('singleton', true)
    .single()
  if (error) throw error
  return { initialized: data.registered_count >= 1 }
}
exports.resend = async ({ staffName, id }) => {
  const d = await m.update(id, { status: 'Invited' })
  await m.auditAdd({ staff_name: staffName, action: `Resent invite to ${d.name}` })
  return d
}
exports.revoke = async ({ staffName, id }) => {
  const d = await m.list().then((l) => l.find((x) => x.id === id))
  await m.delete(id)
  await m.auditAdd({ staff_name: staffName, action: `Revoked invite for ${d?.name || id}` })
  return { ok: true }
}
