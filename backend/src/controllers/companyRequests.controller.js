const s = require('../services/companyRequests.service')
const ctx = (r) => ({ staffId: r.user.id, staffName: r.user.name || 'Cerevyon Staff' })
exports.list = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.list() })
  } catch (e) {
    n(e)
  }
}
exports.demo = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.demo(r.body) })
  } catch (e) {
    n(e)
  }
}
exports.approve = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.approve({ ...ctx(r), id: r.params.id }) })
  } catch (e) {
    n(e)
  }
}
exports.decline = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.decline({ ...ctx(r), id: r.params.id }) })
  } catch (e) {
    n(e)
  }
}
