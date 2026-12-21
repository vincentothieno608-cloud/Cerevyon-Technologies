// Backend/src/routes/aiLearning.routes.js
// CEREVYON - AI Learning Routes
// Mount in server.js: app.use('/api/ai', aiLearningRoutes)

const express = require('express')
const router = express.Router()

const schoolAuth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const {
  validateMarkingScheme,
  validateTutor,
  validateTimetable,
} = require('../middleware/validateAILearning')
const aiLearningController = require('../controllers/aiLearning.controller')

router.use(schoolAuth)
// Students are the primary users of AI Learning; staff roles can preview it too.
router.use(requireRole(['school_admin', 'teacher', 'parent', 'student']))

// POST /api/ai/marking-scheme
router.post('/marking-scheme', validateMarkingScheme, aiLearningController.markingScheme)

// POST /api/ai/tutor
router.post('/tutor', validateTutor, aiLearningController.tutor)

// POST /api/ai/timetable
router.post('/timetable', validateTimetable, aiLearningController.timetable)

// GET /api/ai/uploads
router.get('/uploads', aiLearningController.uploads)

module.exports = router
