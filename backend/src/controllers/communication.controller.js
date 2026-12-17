const commService = require('../services/communication.service')
const getCtx = (req) => ({ schoolId: req.school_id, userId: req.user.id })
exports.create = async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: await commService.createAnnouncement({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}
exports.list = async (req, res, next) => {
  try {
    res.json({ success: true, data: await commService.list(getCtx(req)) })
  } catch (e) {
    next(e)
  }
}
exports.markOpened = async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: await commService.markOpened({ ...getCtx(req), id: req.params.id }),
    })
  } catch (e) {
    next(e)
  }
}
