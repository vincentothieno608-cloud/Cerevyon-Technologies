// Server-only: create auth user for staff via Supabase Admin API. Never from frontend.
const { createClient } = require('@supabase/supabase-js')
const env = require('../config/environment')
const admin = createClient(env.supabase.url, env.supabase.serviceKey)
exports.createStaffLogin = async (req, res, next) => {
  try {
    const { email, password, staff_id } = req.body
    if (req.user.role !== 'Major Admin' && req.user.role !== 'Principal')
      return res.status(403).json({ success: false, message: 'Only Major Admin or Principal' })
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { school_id: req.user.school_id, staff_id, role: 'Teacher' },
    })
    if (error) throw error
    res.json({ success: true, data: { user_id: data.user.id } })
  } catch (e) {
    next(e)
  }
}
