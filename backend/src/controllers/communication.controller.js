const commService = require('../services/communication.service')
const { supabase } = require('../config/supabase')
const { pushAnnouncement } = require('../services/announcementPush.service')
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
exports.push = async (req, res, next) => {
  try {
    const { data: announcement, error } = await supabase
      .from('announcements')
      .select('id, school_id')
      .eq('id', req.params.id)
      .maybeSingle()
    if (error) return next(error)
    if (!announcement)
      return res.status(404).json({ error: 'Announcement not found' })
    if (announcement.school_id !== req.school_id)
      return res.status(403).json({ error: 'That announcement belongs to another school.' })
    const result = await pushAnnouncement(announcement.id)
    res.json({ success: true, data: result })
  } catch (e) {
    next(e)
  }
}
