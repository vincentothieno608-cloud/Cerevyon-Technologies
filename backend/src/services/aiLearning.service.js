// Backend/src/services/aiLearning.service.js
// CEREVYON - AI Learning Service
// NO Analytics data - NO results table, NO marks.
// Timetable from Grade + Pathway + Topics ONLY.

const aiLearningModel = require('../models/ai-learning/aiLearning.model')
const {
  DEMO_MARKING_SCHEME,
  buildMarkingSchemePrompt,
  buildTutorPrompt,
  buildTimetablePrompt,
  parseAIJson,
  callAI,
} = require('../utils/ai')

const TOPICS = {
  STEM: [
    { subject: 'Chemistry', topic: 'Mole Concept', type: 'Practice' },
    { subject: 'Physics', topic: 'Forces', type: 'Study' },
    { subject: 'Biology', topic: 'Cells', type: 'Study' },
    { subject: 'Mathematics', topic: 'Algebra', type: 'Practice' },
    { subject: 'English', topic: 'Essay Writing', type: 'Revision' },
    { subject: 'Kiswahili', topic: 'Insha', type: 'Study' },
    { subject: 'CSL', topic: 'Community Project', type: 'Study' },
  ],
  'Social Sciences': [
    { subject: 'History', topic: 'Colonial Rule', type: 'Study' },
    { subject: 'Business Studies', topic: 'Demand', type: 'Practice' },
    { subject: 'Literature', topic: 'Poetry', type: 'Revision' },
    { subject: 'Mathematics', topic: 'Algebra', type: 'Practice' },
    { subject: 'English', topic: 'Essay Writing', type: 'Study' },
    { subject: 'Kiswahili', topic: 'Insha', type: 'Study' },
    { subject: 'CSL', topic: 'Community Project', type: 'Study' },
  ],
  'Arts & Sports Science': [
    { subject: 'Music & Dance', topic: 'Rhythm', type: 'Practice' },
    { subject: 'Fine Art', topic: 'Colour Theory', type: 'Study' },
    { subject: 'Sports & Recreation', topic: 'Fitness', type: 'Practice' },
    { subject: 'Mathematics', topic: 'Algebra', type: 'Practice' },
    { subject: 'English', topic: 'Essay Writing', type: 'Study' },
    { subject: 'Kiswahili', topic: 'Insha', type: 'Study' },
    { subject: 'CSL', topic: 'Community Project', type: 'Study' },
  ],
}

const SLOTS = [
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:30 - 11:30',
  '11:30 - 12:30',
  '14:00 - 15:00',
  '15:00 - 16:00',
]
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const buildLocalTimetable = ({ grade, pathway, focus }) => {
  const topics = TOPICS[pathway] || TOPICS.STEM
  const seed = Math.floor(Math.random() * 100)
  const days = DAYS.map((day, dayIdx) => ({
    day,
    slots: SLOTS.map((time, slotIdx) => {
      if (slotIdx === 2) return { time, subject: 'Break', topic: 'Rest + Water', type: 'Break' }
      const t = topics[(dayIdx * 3 + slotIdx + seed) % topics.length]
      return { time, subject: t.subject, topic: t.topic, type: t.type }
    }),
  }))
  return {
    grade,
    pathway,
    focus,
    term: 'Term 2 2026',
    week: 'Week 5',
    days,
    is_ai_suggestion: true,
    teacher_to_approve: true,
  }
}

const generateMarkingScheme = async ({
  schoolId,
  userId,
  subject,
  paperType,
  grade,
  pathway,
  questionText,
}) => {
  const prompt = buildMarkingSchemePrompt({ subject, paperType, grade, pathway, questionText })
  const aiText = await callAI(prompt)
  const parsed = aiText ? parseAIJson(aiText) : null
  const result = parsed || { ...DEMO_MARKING_SCHEME, subject }
  result.is_ai_suggestion = true
  result.teacher_to_approve = true

  const saved = await aiLearningModel.createUpload({
    school_id: schoolId,
    user_id: userId,
    subject,
    paper_type: paperType,
    grade,
    pathway,
    question_text: questionText || '',
    marking_scheme: result,
  })

  return { ...result, uploadId: saved?.id || null }
}

const askTutor = async ({ schoolId, userId, message }) => {
  const prompt = buildTutorPrompt(message)
  const aiText = await callAI(prompt)
  const reply =
    aiText ||
    'Good question! Step 1: Write the formula. Step 2: Put in the numbers you were given. Step 3: Answer + units. Want me to show you with an example?'

  await aiLearningModel.createChat({ school_id: schoolId, user_id: userId, message, reply })
  return { reply, is_ai_suggestion: true }
}

const generateTimetable = async ({ schoolId, userId, grade, pathway, focus }) => {
  const prompt = buildTimetablePrompt({ grade, pathway, focus })
  const aiText = await callAI(prompt)
  const parsed = aiText ? parseAIJson(aiText) : null

  const timetable =
    parsed && parsed.days
      ? {
          grade,
          pathway,
          focus,
          days: parsed.days,
          is_ai_suggestion: true,
          teacher_to_approve: true,
        }
      : buildLocalTimetable({ grade, pathway, focus })

  const saved = await aiLearningModel.createTimetable({
    school_id: schoolId,
    user_id: userId,
    grade,
    pathway,
    focus,
    timetable,
  })

  return { ...timetable, timetableId: saved?.id || null }
}

const getUploads = async ({ schoolId, userId }) => {
  return aiLearningModel.listUploads({ school_id: schoolId, user_id: userId })
}

module.exports = {
  generateMarkingScheme,
  askTutor,
  generateTimetable,
  getUploads,
  buildLocalTimetable,
  TOPICS,
  SLOTS,
  DAYS,
}
