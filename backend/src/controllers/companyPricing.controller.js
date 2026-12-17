const s = require('../services/companyPricing.service')
const ctx = (r) => ({ staffId: r.user?.id, staffName: r.user?.name || 'Super Admin — Jeff Jared' })
exports.get = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.get() })
  } catch (e) {
    n(e)
  }
}
exports.update = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.update({ ...ctx(r), ...r.body }) })
  } catch (e) {
    n(e)
  }
}
exports.history = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.history() })
  } catch (e) {
    n(e)
  }
}
exports.calculate = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.calculate(r.body.students) })
  } catch (e) {
    n(e)
  }
}
