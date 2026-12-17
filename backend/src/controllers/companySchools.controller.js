const s = require('../services/companySchools.service')
const ctx = (r) => ({ staffId: r.user.id, staffName: r.user.name || 'Cerevyon Staff' })
exports.list = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.list() })
  } catch (e) {
    n(e)
  }
}
exports.detail = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.detail(r.params.id) })
  } catch (e) {
    n(e)
  }
}
exports.create = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.create({ ...ctx(r), ...r.body }) })
  } catch (e) {
    n(e)
  }
}
exports.bulk = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.bulk({ ...ctx(r), rows: r.body.rows }) })
  } catch (e) {
    n(e)
  }
}
exports.changePlan = async (r, res, n) => {
  try {
    res.json({
      success: true,
      data: await s.changePlan({ ...ctx(r), id: r.params.id, plan: r.body.plan }),
    })
  } catch (e) {
    n(e)
  }
}
exports.toggleStatus = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.toggleStatus({ ...ctx(r), id: r.params.id }) })
  } catch (e) {
    n(e)
  }
}
exports.resetPassword = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.resetPassword({ ...ctx(r), id: r.params.id }) })
  } catch (e) {
    n(e)
  }
}
