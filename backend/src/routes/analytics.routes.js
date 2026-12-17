// routes/analytics.routes.js
// CEREVYON TECHNOLOGIES - Analytics Routes
// Analytics ONLY. Uses your tree: database/supabase.js, middleware/authMiddleware.js
const express = require('express')
const router = express.Router()
const analyticsController = require('../controllers/analytics.controller')

// Your Auth middleware - protects all Analytics routes
// If your file exports { protect } use that, if it exports { requireAuth } change this line only
const schoolAuth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const {
  validateResultEntry,
  validateAdmNo,
  validateCustomRubric,
} = require('../middleware/validateAnalytics')

router.use(schoolAuth)

// --- RESULT ENTRY ---
// GET /api/analytics/results?academicYear=2025-2026&term=Term 2 2026&classLabel=10A&grade=10&stream=10A
router.get('/results', requireRole(['school_admin', 'teacher']), analyticsController.getResultEntry)

// POST /api/analytics/results { students, meta, isFinal }
router.post(
  '/results',
  requireRole(['school_admin', 'teacher']),
  validateResultEntry,
  analyticsController.saveResults,
)

// DELETE /api/analytics/results/:admNo?academicYear=...&term=...&classLabel=...
router.delete(
  '/results/:admNo',
  requireRole(['school_admin']),
  validateAdmNo,
  analyticsController.deleteStudentResults,
)

// GET /api/analytics/results/status?academicYear=...&term=...&classLabel=...
router.get(
  '/results/status',
  requireRole(['school_admin', 'teacher']),
  analyticsController.getSubmissionStatus,
)

// --- DASHBOARD + RANKINGS ---
// GET /api/analytics/dashboard?academicYear=...&term=...&grade=10&stream=10A&pathway=STEM
router.get('/dashboard', requireRole(['school_admin', 'teacher']), analyticsController.getDashboard)

// GET /api/analytics/rankings?academicYear=...&term=...&grade=10&stream=10A&pathway=STEM
router.get('/rankings', requireRole(['school_admin', 'teacher']), analyticsController.getRankings)

// --- REPORT CARD + POLYGON ---
// GET /api/analytics/report/:admNo?academicYear=...&term=...&grade=10
router.get(
  '/report/:admNo',
  requireRole(['school_admin', 'teacher']),
  validateAdmNo,
  analyticsController.getLearnerReport,
)

// GET /api/analytics/polygon/:admNo?mode=subjects|competencies&academicYear=...&term=...&grade=10
router.get(
  '/polygon/:admNo',
  requireRole(['school_admin', 'teacher']),
  validateAdmNo,
  analyticsController.getPolygonData,
)

// --- RUBRICS - Default locked, Custom per-school ---
// GET /api/analytics/rubrics
router.get('/rubrics', requireRole(['school_admin']), analyticsController.getRubrics)

// POST /api/analytics/rubrics { rubric: { code, label, min, max, points, comment, isActive } }
router.post(
  '/rubrics',
  requireRole(['school_admin']),
  validateCustomRubric,
  analyticsController.saveCustomRubric,
)

// DELETE /api/analytics/rubrics/:id
router.delete('/rubrics/:id', requireRole(['school_admin']), analyticsController.deleteCustomRubric)

// POST /api/analytics/rubrics/reset - delete all custom, back to Default CBE
router.post('/rubrics/reset', requireRole(['school_admin']), analyticsController.resetToDefault)

// POST /api/analytics/rubrics/:id/activate
router.post(
  '/rubrics/:id/activate',
  requireRole(['school_admin']),
  analyticsController.setActiveCustomRubric,
)

module.exports = router
