import { Router } from 'express'
import { requireUser } from '../middleware/require-user.js'
import { requireRole } from '../middleware/requireRole.js'
import { validateStudent, validateStaff } from '../middleware/validateAdministration.js'
import * as c from '../controllers/administration.controller.js'

const router = Router()

router.use(requireUser)
router.get('/dashboard', requireRole(['Major Admin', 'Principal', 'Deputy']), c.dashboard)
router.post('/students', requireRole(['Major Admin', 'Principal', 'Deputy']), validateStudent, c.registerStudent)
router.post('/staff', requireRole(['Major Admin', 'Principal', 'Deputy']), validateStaff, c.registerStaff)
router.post('/move-learners', requireRole(['Major Admin', 'Principal', 'Deputy']), c.moveLearners)
router.post('/class-streams', requireRole(['Major Admin', 'Principal', 'Deputy']), c.setClassStreams)
router.post('/change-role', requireRole(['Major Admin']), c.changeRole)
router.get('/school', requireRole(['Major Admin', 'Principal', 'Deputy']), c.getSchool)
router.put('/school', requireRole(['Major Admin']), c.updateSchool)
router.put('/settings', requireRole(['Major Admin']), c.updateSettings)

export default router
