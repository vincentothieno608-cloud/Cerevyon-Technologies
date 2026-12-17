const { supabase } = require('../config/supabase')

function createRequireCompanyRole({ databaseClient }) {
  return (allowed = []) =>
    async (req, res, next) => {
      const email = req.user?.email?.toLowerCase()
      if (!email) return res.status(401).json({ success: false, message: 'Not authenticated' })

      const { data: staff, error } = await databaseClient
        .from('company_staff')
        .select('role, status')
        .eq('email', email)
        .maybeSingle()

      if (error) return next(error)
      if (!staff || staff.status !== 'Active') {
        return res
          .status(403)
          .json({ success: false, message: 'Company staff access is not active.' })
      }

      req.user.company_role = staff.role
      if (allowed.length && !allowed.includes(staff.role)) {
        return res
          .status(403)
          .json({ success: false, message: `Only ${allowed.join(' / ')} can do this` })
      }
      return next()
    }
}

module.exports = createRequireCompanyRole({ databaseClient: supabase })
module.exports.createRequireCompanyRole = createRequireCompanyRole
