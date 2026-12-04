// Backend/src/controllers/aiLearning.controller.js
// CEREVYON - AI Learning Controller
// School from req.user - teacher does NOT select school.
// NO Analytics student data is read here.

const aiLearningService = require('../services/aiLearning.service');

const getContext = (req) => {
  const user = req.user || {};
  return {
    userId: user.id || user.userId || null,
    schoolId: user.school_id || user.schoolId || req.schoolId || null,
  };
};

const markingScheme = async (req, res, next) => {
  try {
    const { schoolId, userId } = getContext(req);
    const { subject, paperType, grade, pathway, questionText } = req.body;

    const result = await aiLearningService.generateMarkingScheme({
      schoolId,
      userId,
      subject,
      paperType: paperType || 'Single Question',
      grade: grade || '10',
      pathway: pathway || 'STEM',
      questionText: questionText || '',
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const tutor = async (req, res, next) => {
  try {
    const { schoolId, userId } = getContext(req);
    const { message } = req.body;
    const result = await aiLearningService.askTutor({ schoolId, userId, message });
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const timetable = async (req, res, next) => {
  try {
    const { schoolId, userId } = getContext(req);
    const { grade, pathway, focus } = req.body;
    const result = await aiLearningService.generateTimetable({
      schoolId,
      userId,
      grade: String(grade),
      pathway,
      focus: focus || 'Balanced',
    });
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const uploads = async (req, res, next) => {
  try {
    const { schoolId, userId } = getContext(req);
    const data = await aiLearningService.getUploads({ schoolId, userId });
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

module.exports = { markingScheme, tutor, timetable, uploads };