const s = require('../services/companySupport.service')
exports.list = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.list() })
  } catch (e) {
    n(e)
  }
}
exports.update = async (r, res, n) => {
  try {
    res.json({ success: true, data: await s.update(r.params.id, r.body) })
  } catch (e) {
    n(e)
  }
}
