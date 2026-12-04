import { supabase } from '../database/supabase.js'

const roleAliases = {
  admin: 'Major Admin',
  'Major Admin': 'Major Admin',
  principal: 'Principal',
  Principal: 'Principal',
  deputy: 'Deputy',
  Deputy: 'Deputy',
  teacher: 'Teacher',
  Teacher: 'Teacher',
  bursar: 'Bursar',
  librarian: 'Librarian',
}

export function requireRole(allowed = []) {
  return async (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated' })

    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', req.user.id)
      .maybeSingle()

    if (error) return next(error)

    const role = roleAliases[profile?.role] || roleAliases[req.user.user_metadata?.role] || 'student'
    if (allowed.length && !allowed.includes(role)) {
      return res.status(403).json({ success: false, message: `Only ${allowed.join(' / ')} can do this` })
    }
    req.user.role = role
    next()
  }
}