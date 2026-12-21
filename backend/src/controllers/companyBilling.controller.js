const s = require('../services/companyBilling.service')
const ctx = (r) => ({ staffId: r.user.id, staffName: r.user.name || 'Cerevyon Staff' })
exports.subs = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.subs() })
  } catch (e) {
    n(e)
  }
}
exports.mpesaList = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.mpesaList() })
  } catch (e) {
    n(e)
  }
}
exports.record = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.record({ ...ctx(r), ...r.body }) })
  } catch (e) {
    n(e)
  }
}
exports.stk = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.stk({ ...ctx(r), ...r.body }) })
  } catch (e) {
    n(e)
  }
}
exports.refund = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.refund({ ...ctx(r), code: r.params.code }) })
  } catch (e) {
    n(e)
  }
}
exports.confirm = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.confirm({ ...ctx(r), code: r.params.code }) })
  } catch (e) {
    n(e)
  }
}
exports.reconcile = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.reconcile(ctx(r)) })
  } catch (e) {
    n(e)
  }
}
