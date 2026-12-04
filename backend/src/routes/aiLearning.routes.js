// Backend/src/routes/aiLearning.routes.js
// CEREVYON - AI Learning Routes
// Mount in server.js: app.use('/api/ai', aiLearningRoutes)

const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const requireUser = require('../middleware/require-user');
const { validateMarkingScheme, validateTutor, validateTimetable } = require('../middleware/validateAILearning');
const aiLearningController = require('../controllers/aiLearning.controller');

router.use(authMiddleware);
router.use(requireUser);

// POST /api/ai/marking-scheme
router.post('/marking-scheme', validateMarkingScheme, aiLearningController.markingScheme);

// POST /api/ai/tutor
router.post('/tutor', validateTutor, aiLearningController.tutor);

// POST /api/ai/timetable
router.post('/timetable', validateTimetable, aiLearningController.timetable);

// GET /api/ai/uploads
router.get('/uploads', aiLearningController.uploads);

module.exports = router;