const s = require('../services/companyTeam.service')
const ctx = (r) => ({ staffId: r.user.id, staffName: r.user.name || 'Cerevyon Staff' })
exports.access = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.access(r.user.email, r.user.email_confirmed_at) })
  } catch (e) {
    n(e)
  }
}
exports.bootstrap = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.bootstrap(r.body) })
  } catch (e) {
    n(e)
  }
}
exports.gate = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.gate(r.body?.code) })
  } catch (e) {
    n(e)
  }
}
exports.list = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.list() })
  } catch (e) {
    n(e)
  }
}
exports.invite = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.invite({ ...ctx(r), ...r.body }) })
  } catch (e) {
    n(e)
  }
}
exports.resend = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.resend({ ...ctx(r), id: r.params.id }) })
  } catch (e) {
    n(e)
  }
}
exports.revoke = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.revoke({ ...ctx(r), id: r.params.id }) })
  } catch (e) {
    n(e)
  }
}
exports.audit = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.audit() })
  } catch (e) {
    n(e)
  }
}
