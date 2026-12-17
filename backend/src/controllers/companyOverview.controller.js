const s = require('../services/companyOverview.service')
exports.get = async (req, res, next) => {
  try {
    res.json({ success: true, data: await s.get() })
  } catch (e) {
    next(e)
  }
}
