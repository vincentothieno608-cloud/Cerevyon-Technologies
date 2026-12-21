// getResultEntry(), saveResults()
// School = default from SchoolContext (set at registration) - NOT a dropdown.

import { supabase } from '../../supabaseClient'
// If supabaseClient lives elsewhere, adjust import to match File 13 / File 23 / File 24.

export const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
}

export const RUBRICS = [
  'Exceeding Expectations',
  'Meeting Expectations',
  'Approaching Expectations',
  'Below Expectations',
]

export const gradeFromMarks = (marks) => {
  if (marks === '' || marks === null || marks === undefined) return '-'
  const m = Number(marks)
  if (Number.isNaN(m) || m < 0 || m > 100) return 'Invalid'
  if (m >= 90) return 'EE1'
  if (m >= 75) return 'EE2'
  if (m >= 58) return 'ME1'
  if (m >= 41) return 'ME2'
  if (m >= 31) return 'AE1'
  if (m >= 21) return 'AE2'
  if (m >= 11) return 'BE1'
  return 'BE2'
}

export const mathsSubjectFor = (pathway) =>
  pathway === 'STEM' ? 'Mathematics - Core Mathematics' : 'Mathematics - Essential Mathematics'

// Build 10 CBE rows for one learner, fixed order
export const buildSubjectRows = (student) => {
  const electives = ELECTIVES_BY_PATHWAY[student.pathway] || ELECTIVES_BY_PATHWAY.STEM
  return [
    { key: 'english', subject: 'English', marks: student.marks?.english ?? '', type: 'exam' },
    {
      key: 'kiswahili',
      subject: 'Kiswahili / KSL',
      marks: student.marks?.kiswahili ?? '',
      type: 'exam',
    },
    {
      key: 'mathematics',
      subject: mathsSubjectFor(student.pathway),
      marks: student.marks?.mathematics ?? '',
      type: 'exam',
    },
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
      marks: null,
      rubric: student.rubrics?.pe || 'Meeting Expectations',
      type: 'rubric',
    },
    {
      key: 'ict',
      subject: 'ICT Skills',
      marks: null,
      rubric: student.rubrics?.ict || 'Meeting Expectations',
      type: 'rubric',
    },
    {
      key: 'pastoral',
      subject: 'Pastoral / Religious Instruction',
      marks: null,
      rubric: student.rubrics?.pastoral || 'Meeting Expectations',
      type: 'rubric',
    },
  ]
}

export const validateStudents = (students) => {
  for (const s of students) {
    if (!s.name?.trim()) return `Student with Adm ${s.adm || '(no Adm)'} is missing a name.`
    if (!s.adm?.trim()) return `Student ${s.name} is missing Adm No.`
    for (const k of ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3']) {
      const v = s.marks?.[k]
      if (v !== '' && v !== null && v !== undefined) {
        const n = Number(v)
        if (Number.isNaN(n) || n < 0 || n > 100) {
          return `Invalid marks for ${s.name} (${s.adm}) - marks must be 0-100.`
        }
      }
    }
  }
  return null
}

/**
 * getResultEntry({ schoolId, academicYear, term, classLabel, grade, stream })
 * Returns: { students: [...] } - shape File 10 table uses.
 * Empty array if nothing saved yet - caller keeps demo / blank table.
 */
export const getResultEntry = async ({
  schoolId,
  academicYear,
  term,
  classLabel,
  grade,
  stream,
} = {}) => {
  let query = supabase
    .from('results')
    .select('*')
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term)
  if (classLabel) query = query.eq('class_label', classLabel)
  if (grade) query = query.eq('grade', String(grade))
  if (stream) query = query.eq('stream', stream)

  const { data, error } = await query.order('adm_no', { ascending: true })
  if (error) throw error
  if (!data || data.length === 0) return { students: [], found: false }

  const byAdm = new Map()
  data.forEach((row) => {
    if (!byAdm.has(row.adm_no)) {
      byAdm.set(row.adm_no, {
        id: byAdm.size + 1,
        name: row.student_name,
        adm: row.adm_no,
        pathway: row.pathway,
        marks: { english: '', kiswahili: '', mathematics: '', csl: '', e1: '', e2: '', e3: '' },
        rubrics: {
          pe: 'Meeting Expectations',
          ict: 'Meeting Expectations',
          pastoral: 'Meeting Expectations',
        },
      })
    }
    const st = byAdm.get(row.adm_no)
    const order = buildSubjectRows(st)
    const match = order.find((o) => o.subject === row.subject)
    if (match) {
      if (match.type === 'exam') st.marks[match.key] = row.marks ?? ''
      else st.rubrics[match.key] = row.rubric || 'Meeting Expectations'
    }
  })

  return { students: Array.from(byAdm.values()), found: true }
}

/**
 * fetchClassRoster({ schoolId, grade, stream, pathway })
 * Registered students (roster) for the Result Entry grid, in learner shape
 * with blank marks. Used by loadResultEntry() so newly registered students
 * appear in analytics BEFORE any results exist.
 */
export const fetchClassRoster = async ({ schoolId, grade, stream, pathway } = {}) => {
  let query = supabase
    .from('students')
    .select('id, adm_no, full_name, pathway, classes(name, grade), streams(name)')
    .eq('school_id', schoolId)
    .order('adm_no', { ascending: true })
  if (pathway && pathway !== 'All') query = query.eq('pathway', pathway)
  const { data, error } = await query
  if (error) throw error
  let rows = data || []
  if (grade && grade !== 'All') rows = rows.filter((s) => String(s.classes?.grade) === String(grade))
  if (stream && stream !== 'All') rows = rows.filter((s) => s.streams?.name === stream)
  return rows.map((s, i) => ({
    id: i + 1,
    name: s.full_name,
    adm: s.adm_no,
    pathway: s.pathway,
    stream: s.streams?.name || '',
    grade: s.classes?.grade || '',
    marks: { english: '', kiswahili: '', mathematics: '', csl: '', e1: '', e2: '', e3: '' },
    rubrics: {
      pe: 'Meeting Expectations',
      ict: 'Meeting Expectations',
      pastoral: 'Meeting Expectations',
    },
  }))
}

/**
 * loadResultEntry({ schoolId, academicYear, term, classLabel, grade, stream, pathway })
 * Roster (registered students) MERGED with saved results for the class/term.
 * Saved marks win; roster students without saved results get blank entries;
 * saved results for students no longer on the roster stay visible.
 * Returns: { students, found, rosterCount, savedCount }
 */
export const loadResultEntry = async (params = {}) => {
  const { schoolId, academicYear, term, classLabel, grade, stream, pathway } = params
  const [roster, saved] = await Promise.all([
    fetchClassRoster({ schoolId, grade, stream, pathway }),
    getResultEntry({ schoolId, academicYear, term, classLabel, grade, stream }),
  ])
  const savedByAdm = new Map(saved.students.map((s) => [s.adm, s]))
  const merged = roster.map((s) => {
    const hit = savedByAdm.get(s.adm)
    if (!hit) return s
    savedByAdm.delete(s.adm)
    return {
      ...s,
      name: hit.name || s.name,
      pathway: hit.pathway || s.pathway,
      marks: hit.marks,
      rubrics: hit.rubrics,
    }
  })
  const extras = Array.from(savedByAdm.values()).map((s, i) => ({ ...s, id: roster.length + i + 1 }))
  const students = [...merged, ...extras]
  return {
    students,
    found: students.length > 0,
    rosterCount: roster.length,
    savedCount: saved.students.length,
  }
}

/**
 * saveResults({ students, meta, isFinal })
 * meta: { schoolId, school, academicYear, term, classLabel, grade, stream, assessmentType }
 * Upserts 10 rows per student. status: 'Draft' | 'Final'
 */
export const saveResults = async ({ students, meta, isFinal = false }) => {
  const err = validateStudents(students)
  if (err) throw new Error(err)

  const rows = []
  students.forEach((s) => {
    buildSubjectRows(s).forEach((r) => {
      rows.push({
        school_id: meta.schoolId,
        school_name: meta.school,
        academic_year: meta.academicYear,
        term: meta.term,
        class_label: meta.classLabel,
        grade: meta.grade,
        stream: meta.stream,
        assessment_type: meta.assessmentType,
        student_name: s.name,
        adm_no: s.adm,
        pathway: s.pathway,
        subject: r.subject,
        marks: r.type === 'exam' ? (r.marks === '' ? null : Number(r.marks)) : null,
        rubric: r.type === 'rubric' ? r.rubric : null,
        status: isFinal ? 'Final' : 'Draft',
        updated_at: new Date().toISOString(),
      })
    })
  })

  const { error } = await supabase
    .from('results')
    .upsert(rows, { onConflict: 'school_id,academic_year,term,class_label,adm_no,subject' })
  if (error) throw error
  return { saved: rows.length, students: students.length }
}

/** Delete all results for one student in this class/term. */
export const deleteStudentResults = async ({ schoolId, academicYear, term, classLabel, admNo }) => {
  const { error } = await supabase
    .from('results')
    .delete()
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term)
    .eq('class_label', classLabel)
    .eq('adm_no', admNo)
  if (error) throw error
  return true
}

/** 'Not Started' | 'Draft' | 'Final' - used to lock editing after Final. */
export const getSubmissionStatus = async ({ schoolId, academicYear, term, classLabel }) => {
  const { data, error } = await supabase
    .from('results')
    .select('status')
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term)
    .eq('class_label', classLabel)
    .limit(1)
  if (error) throw error
  if (!data || data.length === 0) return 'Not Started'
  return data[0].status || 'Draft'
}

export default {
  getResultEntry,
  fetchClassRoster,
  loadResultEntry,
  saveResults,
  deleteStudentResults,
  getSubmissionStatus,
  validateStudents,
  buildSubjectRows,
  gradeFromMarks,
}
