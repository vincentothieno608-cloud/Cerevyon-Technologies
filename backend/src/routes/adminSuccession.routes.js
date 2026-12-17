const { Router } = require('express')
const schoolAuth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const requireRecentAuth = require('../middleware/requireRecentAuth')
const requireUser = require('../middleware/require-user')
const controller = require('../controllers/adminSuccession.controller')

const router = Router()
router.get('/my-invitations', requireUser, controller.myInvitations)
router.use(schoolAuth)
router.get('/teachers', requireRole(['school_admin']), controller.teachers)
router.get('/invitations', requireRole(['school_admin', 'teacher']), controller.invitations)
router.post('/invitations', requireRole(['school_admin']), requireRecentAuth, controller.invite)
router.post(
  '/invitations/:id/accept',
  requireRole(['teacher']),
  requireRecentAuth,
  controller.accept,
)
router.post(
  '/invitations/:id/decline',
  requireRole(['teacher']),
  requireRecentAuth,
  controller.decline,
)
router.post(
  '/invitations/:id/cancel',
  requireRole(['school_admin']),
  requireRecentAuth,
  controller.cancel,
)
router.get('/history', requireRole(['school_admin']), controller.history)

module.exports = router
