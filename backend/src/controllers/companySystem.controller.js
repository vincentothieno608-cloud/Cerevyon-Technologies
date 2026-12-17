const s = require('../services/companySystem.service')
const ctx = (r) => ({ staffId: r.user.id, staffName: r.user.name || 'Cerevyon Staff' })
exports.flags = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.flags() })
  } catch (e) {
    n(e)
  }
}
exports.toggle = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.toggle({ ...ctx(r), key: r.body.key, on: r.body.on }) })
  } catch (e) {
    n(e)
  }
}
exports.status = async (r, res, n) => {
  try {
    res.json({
      success: true,
      data: { web: 'Operational', db: 'Operational', storage: 'Operational' },
    })
  } catch (e) {
    n(e)
  }
}
