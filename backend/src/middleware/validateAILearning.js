// Backend/src/middleware/validateAILearning.js
// CEREVYON - Validate AI Learning requests

const validateMarkingScheme = (req, res, next) => {
  const { subject, paperType } = req.body
  if (!subject || typeof subject !== 'string') {
    return res.status(400).json({ success: false, message: 'Subject is required' })
  }
  if (!paperType || typeof paperType !== 'string') {
    return res.status(400).json({ success: false, message: 'Paper Type is required' })
  }
  return next()
}

const validateTutor = (req, res, next) => {
  const { message } = req.body
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' })
  }
  if (message.length > 2000) {
    return res.status(400).json({ success: false, message: 'Message too long (max 2000 chars)' })
  }
  return next()
}

const validateTimetable = (req, res, next) => {
  const { grade, pathway, focus } = req.body
  const validGrades = ['10', '11', '12', 10, 11, 12]
  const validPathways = ['STEM', 'Social Sciences', 'Arts & Sports Science']
  if (!validGrades.includes(grade)) {
    return res.status(400).json({ success: false, message: 'Grade must be 10, 11 or 12' })
  }
  if (!validPathways.includes(pathway)) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Pathway must be STEM, Social Sciences or Arts & Sports Science',
      })
  }
  if (focus && typeof focus !== 'string') {
    return res.status(400).json({ success: false, message: 'Focus must be text' })
  }
  return next()
}

module.exports = { validateMarkingScheme, validateTutor, validateTimetable }
