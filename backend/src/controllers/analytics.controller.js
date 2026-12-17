// controllers/analytics.controller.js
// CEREVYON TECHNOLOGIES - Analytics Controller
// Analytics ONLY. Thin controller: calls Service + Model, returns JSON.
// No CBE maths here - all maths lives in services/analytics.service.js
const analyticsService = require('../services/analytics.service')
const Result = require('../models/analytics/result.model')
const CustomRubric = require('../models/analytics/customRubric.model')

// School = from logged-in account (require-user / authMiddleware sets req.user)
// NEVER from frontend dropdown. Teacher does not select school.
const getSchoolId = (req) => req.school_id

// ---------- RESULT ENTRY ----------

exports.getResultEntry = async (req, res, next) => {
  try {
    const rows = await Result.findByFilters({
      schoolId: getSchoolId(req),
      ...req.query,
      database: req.supabase,
    })
    res.json({
      students: analyticsService.groupRowsToLearners(rows),
      found: rows.length > 0,
    })
  } catch (err) {
    next(err)
  }
}

exports.saveResults = async (req, res, next) => {
  try {
    const { students, meta, isFinal } = req.body
    const mayApprove = req.user.role === 'school_admin' && !!isFinal
    const rows = analyticsService.buildResultRows(students, {
      ...meta,
      schoolId: getSchoolId(req),
      isFinal: mayApprove,
    })
    if (mayApprove) {
      const approvedAt = new Date().toISOString()
      rows.forEach((row) => {
        row.approved_by = req.user.id
        row.approved_at = approvedAt
      })
    }
    const saved = await Result.upsertMany(rows, req.supabase)
    res.json({ saved: saved.length, students: students.length })
  } catch (err) {
    next(err)
  }
}

exports.deleteStudentResults = async (req, res, next) => {
  try {
    await Result.deleteByAdm({
      schoolId: getSchoolId(req),
      admNo: req.params.admNo,
      ...req.query,
      database: req.supabase,
    })
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
}

exports.getSubmissionStatus = async (req, res, next) => {
  try {
    const status = await Result.getStatus({
      schoolId: getSchoolId(req),
      ...req.query,
      database: req.supabase,
    })
    res.json({ status })
  } catch (err) {
    next(err)
  }
}

// ---------- DASHBOARD + RANKINGS ----------

exports.getDashboard = async (req, res, next) => {
  try {
    const rows = await Result.findByFilters({
      schoolId: getSchoolId(req),
      ...req.query,
      database: req.supabase,
    })
    res.json(analyticsService.buildDashboard(rows, req.query))
  } catch (err) {
    next(err)
  }
}

exports.getRankings = async (req, res, next) => {
  try {
    const query = { schoolId: getSchoolId(req), ...req.query }
    if (req.user.role !== 'teacher') query.database = req.supabase
    const rows = await Result.findByFilters(query)
    res.json(analyticsService.buildRankings(rows, req.query))
  } catch (err) {
    next(err)
  }
}

// ---------- REPORT CARD + POLYGON ----------

exports.getLearnerReport = async (req, res, next) => {
  try {
    const rows = await Result.findByFilters({
      schoolId: getSchoolId(req),
      ...req.query,
      database: req.supabase,
    })
    const report = analyticsService.buildLearnerReport(rows, req.params.admNo)
    if (!report) return res.status(404).json({ error: 'Learner not found' })
    res.json(report)
  } catch (err) {
    next(err)
  }
}

exports.getPolygonData = async (req, res, next) => {
  try {
    const rows = await Result.findByFilters({
      schoolId: getSchoolId(req),
      ...req.query,
      database: req.supabase,
    })
    const data = analyticsService.buildPolygon(rows, req.params.admNo, req.query.mode || 'subjects')
    if (!data) return res.status(404).json({ error: 'Learner not found' })
    res.json(data)
  } catch (err) {
    next(err)
  }
}

// ---------- RUBRICS - Default locked, Custom per-school ----------

exports.getRubrics = async (req, res, next) => {
  try {
    const custom = await CustomRubric.findBySchool(getSchoolId(req))
    res.json({
      defaultRubrics: analyticsService.DEFAULT_RUBRICS,
      customRubrics: custom,
      activeRubricSet: custom.some((r) => r.isActive) ? 'custom' : 'default',
    })
  } catch (err) {
    next(err)
  }
}

exports.saveCustomRubric = async (req, res, next) => {
  try {
    const saved = await CustomRubric.upsert({
      schoolId: getSchoolId(req),
      ...req.body.rubric,
    })
    res.json(saved)
  } catch (err) {
    next(err)
  }
}

exports.deleteCustomRubric = async (req, res, next) => {
  try {
    await CustomRubric.deleteOne({ schoolId: getSchoolId(req), id: req.params.id })
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
}

exports.resetToDefault = async (req, res, next) => {
  try {
    await CustomRubric.deleteAllForSchool(getSchoolId(req))
    res.json({
      defaultRubrics: analyticsService.DEFAULT_RUBRICS,
      customRubrics: [],
      activeRubricSet: 'default',
    })
  } catch (err) {
    next(err)
  }
}

exports.setActiveCustomRubric = async (req, res, next) => {
  try {
    await CustomRubric.setActive({ schoolId: getSchoolId(req), id: req.params.id })
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
}
