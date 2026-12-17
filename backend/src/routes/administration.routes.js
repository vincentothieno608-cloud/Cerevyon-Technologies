const { Router } = require('express')
const schoolAuth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const { validateStudent, validateStaff } = require('../middleware/validateAdministration')
const c = require('../controllers/administration.controller')

const router = Router()

router.use(schoolAuth)
router.get('/dashboard', requireRole(['Major Admin', 'Principal', 'Deputy']), c.dashboard)
router.post(
  '/students',
  requireRole(['Major Admin', 'Principal', 'Deputy']),
  validateStudent,
  c.registerStudent,
)
router.post(
  '/staff',
  requireRole(['Major Admin', 'Principal', 'Deputy']),
  validateStaff,
  c.registerStaff,
)
router.post('/move-learners', requireRole(['Major Admin', 'Principal', 'Deputy']), c.moveLearners)
router.post(
  '/class-streams',
  requireRole(['Major Admin', 'Principal', 'Deputy']),
  c.setClassStreams,
)
router.get('/school', requireRole(['Major Admin', 'Principal', 'Deputy']), c.getSchool)
router.put('/school', requireRole(['Major Admin']), c.updateSchool)
router.put('/settings', requireRole(['Major Admin']), c.updateSettings)

module.exports = router
