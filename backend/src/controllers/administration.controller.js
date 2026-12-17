const adminService = require('../services/administration.service')

const getCtx = (req) => ({
  schoolId: req.school_id,
  userId: req.user.id,
  supabase: req.supabase,
})

async function dashboard(req, res, next) {
  try {
    res.json({ success: true, data: await adminService.dashboard(getCtx(req)) })
  } catch (e) {
    next(e)
  }
}
async function registerStudent(req, res, next) {
  try {
    res.json({
      success: true,
      data: await adminService.registerStudent({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}
async function registerStaff(req, res, next) {
  try {
    res.json({
      success: true,
      data: await adminService.registerStaff({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}
async function moveLearners(req, res, next) {
  try {
    res.json({
      success: true,
      data: await adminService.moveLearners({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}
async function setClassStreams(req, res, next) {
  try {
    res.json({
      success: true,
      data: await adminService.setClassStreams({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}
async function getSchool(req, res, next) {
  try {
    res.json({ success: true, data: await adminService.getSchool(getCtx(req)) })
  } catch (e) {
    next(e)
  }
}
async function updateSchool(req, res, next) {
  try {
    res.json({
      success: true,
      data: await adminService.updateSchool({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}
async function updateSettings(req, res, next) {
  try {
    res.json({
      success: true,
      data: await adminService.updateSettings({ ...req.body, ...getCtx(req) }),
    })
  } catch (e) {
    next(e)
  }
}

module.exports = {
  dashboard,
  registerStudent,
  registerStaff,
  moveLearners,
  setClassStreams,
  getSchool,
  updateSchool,
  updateSettings,
}
