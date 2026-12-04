import * as adminService from '../services/administration.service.js'

const getCtx = (req) => ({
  schoolId: req.user.school_id || req.user.schoolId,
  userId: req.user.id,
})

export async function dashboard(req, res, next) {
  try { res.json({ success: true, data: await adminService.dashboard(getCtx(req)) }) } catch (e) { next(e) }
}
export async function registerStudent(req, res, next) {
  try { res.json({ success: true, data: await adminService.registerStudent({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
export async function registerStaff(req, res, next) {
  try { res.json({ success: true, data: await adminService.registerStaff({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
export async function moveLearners(req, res, next) {
  try { res.json({ success: true, data: await adminService.moveLearners({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
export async function setClassStreams(req, res, next) {
  try { res.json({ success: true, data: await adminService.setClassStreams({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
export async function changeRole(req, res, next) {
  try { res.json({ success: true, data: await adminService.changeRole({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
export async function getSchool(req, res, next) {
  try { res.json({ success: true, data: await adminService.getSchool(getCtx(req)) }) } catch (e) { next(e) }
}
export async function updateSchool(req, res, next) {
  try { res.json({ success: true, data: await adminService.updateSchool({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
export async function updateSettings(req, res, next) {
  try { res.json({ success: true, data: await adminService.updateSettings({ ...getCtx(req), ...req.body }) }) } catch (e) { next(e) }
}
