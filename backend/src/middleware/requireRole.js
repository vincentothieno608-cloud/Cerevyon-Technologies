const { supabase } = require('../database/supabase')

const ROLE_ALIASES = new Map([
  ['admin', 'school_admin'],
  ['major_admin', 'school_admin'],
  ['principal', 'school_admin'],
  ['deputy', 'school_admin'],
  ['school_admin', 'school_admin'],
  ['school_administrator', 'school_admin'],
  ['teacher', 'teacher'],
  ['parent', 'parent'],
  ['student', 'student'],
])

function normalizeRole(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
  return ROLE_ALIASES.get(key) || null
}

function createRequireRole({ databaseClient }) {
  return function requireRole(allowed = []) {
    const permittedRoles = new Set(allowed.map(normalizeRole).filter(Boolean))

    return async (request, response, next) => {
      if (!request.user) {
        return response.status(401).json({ error: 'Sign in is required.' })
      }

      let role = normalizeRole(request.user.role)
      if (!role) {
        const { data: profile, error } = await databaseClient
          .from('user_profiles')
          .select('role')
          .eq('id', request.user.id)
          .maybeSingle()

        if (error) return next(error)
        role = normalizeRole(profile?.role)
      }

      if (!role || !permittedRoles.has(role)) {
        return response
          .status(403)
          .json({ error: 'You do not have permission to access this feature.' })
      }

      request.user.role = role
      return next()
    }
  }
}

const requireRole = createRequireRole({ databaseClient: supabase })

module.exports = requireRole
module.exports.createRequireRole = createRequireRole
module.exports.normalizeRole = normalizeRole
