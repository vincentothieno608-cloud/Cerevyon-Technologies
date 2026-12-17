// utils/cbe.js
// CEREVYON TECHNOLOGIES - CBE Helpers
// Analytics ONLY. Single source of truth for CBE.
// MUST match frontend src/utils/cbe.js exactly.
// Fixed order must NEVER change.

// ---------- PATHWAYS + ELECTIVES ----------

const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
}

const VALID_PATHWAYS = ['STEM', 'Social Sciences', 'Arts & Sports Science']

// ---------- DEFAULT CBE - LOCKED ----------

const DEFAULT_RUBRICS = [
  { code: 'EE1', label: 'Exceeding Expectations 1', min: 90, max: 100, points: 8, al: 1 },
  { code: 'EE2', label: 'Exceeding Expectations 2', min: 75, max: 89, points: 7, al: 2 },
  { code: 'ME1', label: 'Meeting Expectations 1', min: 58, max: 74, points: 6, al: 3 },
  { code: 'ME2', label: 'Meeting Expectations 2', min: 41, max: 57, points: 5, al: 4 },
  { code: 'AE1', label: 'Approaching Expectations 1', min: 31, max: 40, points: 4, al: 5 },
  { code: 'AE2', label: 'Approaching Expectations 2', min: 21, max: 30, points: 3, al: 6 },
  { code: 'BE1', label: 'Below Expectations 1', min: 11, max: 20, points: 2, al: 7 },
  { code: 'BE2', label: 'Below Expectations 2', min: 0, max: 10, points: 1, al: 8 },
]

const DEFAULT_NON_EXAMINED = [
  { code: 'EE', label: 'Exceeding Expectations' },
  { code: 'ME', label: 'Meeting Expectations' },
  { code: 'AE', label: 'Approaching Expectations' },
  { code: 'BE', label: 'Below Expectations' },
]

// ---------- MARKS -> GRADE / AL / POINTS ----------

const gradeToAL = (marks) => {
  if (marks === null || marks === undefined || marks === '') return null
  const m = Number(marks)
  if (Number.isNaN(m)) return null
  if (m >= 90) return 1
  if (m >= 75) return 2
  if (m >= 58) return 3
  if (m >= 41) return 4
  if (m >= 31) return 5
  if (m >= 21) return 6
  if (m >= 11) return 7
  return 8
}

const gradeToCode = (marks) => {
  const al = gradeToAL(marks)
  return (
    { 1: 'EE1', 2: 'EE2', 3: 'ME1', 4: 'ME2', 5: 'AE1', 6: 'AE2', 7: 'BE1', 8: 'BE2' }[al] || '-'
  )
}

const gradeToPoints = (marks) => {
  const al = gradeToAL(marks)
  if (al === null) return 0
  return 9 - al // AL 1 = 8 points ... AL 8 = 1 point
}

// ---------- SUBJECT ROWS - FIXED CBE ORDER ----------

// student: { pathway, marks: { english, kiswahili, mathematics, csl, e1, e2, e3 }, rubrics: { pe, ict, pastoral } }
// Returns 10 rows: Rows 1-7 exam, Rows 8-10 rubric-only
const buildSubjectRows = (student) => {
  const electives = ELECTIVES_BY_PATHWAY[student.pathway] || ELECTIVES_BY_PATHWAY.STEM
  const maths =
    student.pathway === 'STEM'
      ? 'Mathematics - Core Mathematics'
      : 'Mathematics - Essential Mathematics'

  return [
    { key: 'english', subject: 'English', marks: student.marks?.english ?? '', type: 'exam' },
    {
      key: 'kiswahili',
      subject: 'Kiswahili / KSL',
      marks: student.marks?.kiswahili ?? '',
      type: 'exam',
    },
    { key: 'mathematics', subject: maths, marks: student.marks?.mathematics ?? '', type: 'exam' },
    {
      key: 'csl',
      subject: 'Community Service Learning (CSL)',
      marks: student.marks?.csl ?? '',
      type: 'exam',
    },
    { key: 'e1', subject: electives[0], marks: student.marks?.e1 ?? '', type: 'exam' },
    { key: 'e2', subject: electives[1], marks: student.marks?.e2 ?? '', type: 'exam' },
    { key: 'e3', subject: electives[2], marks: student.marks?.e3 ?? '', type: 'exam' },
    {
      key: 'pe',
      subject: 'Physical Education (PE)',
      rubric: student.rubrics?.pe || 'Meeting Expectations',
      type: 'rubric',
    },
    {
      key: 'ict',
      subject: 'ICT Skills',
      rubric: student.rubrics?.ict || 'Meeting Expectations',
      type: 'rubric',
    },
    {
      key: 'pastoral',
      subject: 'Pastoral / Religious Instruction',
      rubric: student.rubrics?.pastoral || 'Meeting Expectations',
      type: 'rubric',
    },
  ]
}

module.exports = {
  ELECTIVES_BY_PATHWAY,
  VALID_PATHWAYS,
  DEFAULT_RUBRICS,
  DEFAULT_NON_EXAMINED,
  gradeToAL,
  gradeToCode,
  gradeToPoints,
  buildSubjectRows,
}
