// services/analytics.service.js
// CEREVYON TECHNOLOGIES - Analytics Service
// Analytics ONLY. All CBE maths. No Supabase here - Models do that.
// Uses utils/cbe.js - same CBE as frontend.
const {
  DEFAULT_RUBRICS,
  ELECTIVES_BY_PATHWAY,
  gradeToAL,
  gradeToCode,
  buildSubjectRows,
} = require('../utils/cbe')

const CBE_KEYS = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3']

// ---------- GROUPING ----------

// DB: 10 rows per learner (7 exam + 3 rubric) -> 1 learner object for frontend table
function groupRowsToLearners(rows) {
  const map = new Map()
  ;(rows || []).forEach((r) => {
    if (!map.has(r.adm_no)) {
      map.set(r.adm_no, {
        name: r.student_name,
        adm: r.adm_no,
        pathway: r.pathway,
        stream: r.stream,
        grade: r.grade,
        marks: { english: '', kiswahili: '', mathematics: '', csl: '', e1: '', e2: '', e3: '' },
        rubrics: {
          pe: 'Meeting Expectations',
          ict: 'Meeting Expectations',
          pastoral: 'Meeting Expectations',
        },
      })
    }
    const st = map.get(r.adm_no)
    const order = buildSubjectRows(st)
    const match = order.find((o) => o.subject === r.subject)
    if (match) {
      if (match.type === 'exam') st.marks[match.key] = r.marks ?? ''
      else st.rubrics[match.key] = r.rubric || 'Meeting Expectations'
    }
  })
  return Array.from(map.values())
}

// Frontend: 1 learner object -> 10 DB rows
function buildResultRows(students, meta) {
  const rows = []
  ;(students || []).forEach((s) => {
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
        status: meta.isFinal ? 'Final' : 'Draft',
        updated_at: new Date().toISOString(),
      })
    })
  })
  return rows
}

// ---------- TOTALS ----------

// Rows 1-7 examinable ONLY. Non-examined never count.
function totalsForLearner(results) {
  const scored = results.filter((r) => r.marks !== null && r.marks !== undefined && r.marks !== '')
  const total = scored.reduce((s, r) => s + Number(r.marks), 0)
  const totalAL = scored.reduce((s, r) => s + (gradeToAL(r.marks) || 0), 0)
  return {
    total,
    totalAL,
    mean: scored.length ? Number((total / scored.length).toFixed(1)) : 0,
    meanAL: scored.length ? Number((totalAL / scored.length).toFixed(2)) : 0,
    points: scored.reduce((s, r) => s + (9 - (gradeToAL(r.marks) || 1)), 0),
  }
}

// ---------- RANKINGS ----------

// Position helper: Total desc, Mean AL asc tie-break, ties share position
function assignPositions(list) {
  const sorted = [...list].sort((a, b) => b.total - a.total || a.meanAL - b.meanAL)
  let lastTotal = null
  let lastPos = 0
  sorted.forEach((l, i) => {
    const pos = l.total === lastTotal ? lastPos : i + 1
    lastTotal = l.total
    lastPos = pos
    l.position = pos
  })
  return sorted
}

function buildRankings(rows, query = {}) {
  let learners = groupRowsToLearners(rows).map((st) => {
    const order = buildSubjectRows(st)
    const results = order
      .filter((o) => o.type === 'exam')
      .map((o) => ({ subject: o.subject, marks: o.marks === '' ? null : Number(o.marks) }))
    return { ...st, ...totalsForLearner(results) }
  })

  if (query.pathway) learners = learners.filter((l) => l.pathway === query.pathway)
  if (query.stream) learners = learners.filter((l) => l.stream === query.stream)

  learners = assignPositions(learners)
  return { learners, total: learners.length }
}

// ---------- DASHBOARD ----------

function buildDashboard(rows, query = {}) {
  const { learners } = buildRankings(rows, query)
  const totals = learners.map((l) => l.total)
  return {
    totalLearners: learners.length,
    schoolMean: learners.length
      ? Number((totals.reduce((s, v) => s + v, 0) / totals.length / 7).toFixed(1))
      : 0,
    schoolMeanAL: learners.length
      ? Number((learners.reduce((s, l) => s + l.meanAL, 0) / learners.length).toFixed(2))
      : 0,
    topLearner: learners[0] || null,
    learners: learners.slice(0, 10),
  }
}

// ---------- REPORT CARD ----------

function buildLearnerReport(rows, admNo) {
  const all = buildRankings(rows, {})
  const mine = all.learners.find((l) => l.adm === admNo)
  if (!mine) return null

  const order = buildSubjectRows(mine)

  const results = order
    .filter((o) => o.type === 'exam')
    .map((o) => {
      const marks = o.marks === '' ? null : Number(o.marks)
      return {
        subject: o.subject,
        marks,
        grade: marks === null ? '-' : gradeToCode(marks),
        al: marks === null ? '-' : gradeToAL(marks),
        points: marks === null ? 0 : 9 - (gradeToAL(marks) || 1),
      }
    })

  const nonExamined = order
    .filter((o) => o.type === 'rubric')
    .map((o) => ({
      subject: o.subject,
      rubric: o.rubric,
      code: o.rubric.startsWith('Exceeding')
        ? 'EE'
        : o.rubric.startsWith('Meeting')
          ? 'ME'
          : o.rubric.startsWith('Approaching')
            ? 'AE'
            : 'BE',
    }))

  const totals = totalsForLearner(results)

  // Stream averages - same stream only
  const streamLearners = all.learners.filter((l) => l.stream === mine.stream)
  const streamAvg = {}
  CBE_KEYS.forEach((k) => {
    const vals = streamLearners
      .map((l) => l.marks[k])
      .filter((v) => v !== '' && v !== undefined && v !== null)
      .map(Number)
    streamAvg[k] = vals.length
      ? Number((vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1))
      : 0
  })

  // Positions
  const streamRanked = buildRankings(rows, { stream: mine.stream })
  const pathwayRanked = buildRankings(rows, { pathway: mine.pathway })

  return {
    learner: mine,
    results,
    nonExamined,
    totals,
    positions: {
      overall: mine.position,
      stream: streamRanked.learners.find((l) => l.adm === admNo)?.position ?? null,
      pathway: pathwayRanked.learners.find((l) => l.adm === admNo)?.position ?? null,
      totalLearners: all.learners.length,
      pathwayLearners: pathwayRanked.learners.length,
      streamLearners: streamLearners.length,
    },
    streamAvg,
    gapItems: results.map((r, i) => ({
      key: CBE_KEYS[i],
      label: r.subject,
      learnerScore: r.marks ?? 0,
      streamScore: streamAvg[CBE_KEYS[i]],
    })),
  }
}

// ---------- POLYGON ----------

function buildPolygon(rows, admNo, mode = 'subjects') {
  const report = buildLearnerReport(rows, admNo)
  if (!report) return null

  if (mode === 'competencies') {
    const m = report.learner.marks
    const stream = report.streamAvg
    const comp = (parts, src) => parts.reduce((s, [k, w]) => s + (Number(src[k]) || 0) * w, 0)
    const defs = [
      [
        'Communication',
        [
          ['english', 0.5],
          ['kiswahili', 0.5],
        ],
      ],
      [
        'Numeracy',
        [
          ['mathematics', 0.6],
          ['e1', 0.2],
          ['e2', 0.2],
        ],
      ],
      [
        'Critical Thinking',
        [
          ['mathematics', 0.3],
          ['e1', 0.3],
          ['e2', 0.2],
          ['e3', 0.2],
        ],
      ],
      [
        'Creativity',
        [
          ['e3', 0.4],
          ['english', 0.3],
          ['csl', 0.3],
        ],
      ],
      [
        'Collaboration & Citizenship',
        [
          ['csl', 0.6],
          ['kiswahili', 0.2],
          ['english', 0.2],
        ],
      ],
    ]
    return {
      learner: report.learner,
      mode: 'competencies',
      labels: defs.map((d) => d[0]),
      learnerScores: defs.map((d) => Number(comp(d[1], m).toFixed(1))),
      streamScores: defs.map((d) => Number(comp(d[1], stream).toFixed(1))),
    }
  }

  // Default: subjects
  return {
    learner: report.learner,
    mode: 'subjects',
    labels: report.results.map((r) => r.subject),
    learnerScores: report.results.map((r) => r.marks ?? 0),
    streamScores: CBE_KEYS.map((k) => report.streamAvg[k]),
  }
}

module.exports = {
  DEFAULT_RUBRICS,
  ELECTIVES_BY_PATHWAY,
  groupRowsToLearners,
  buildResultRows,
  totalsForLearner,
  buildRankings,
  buildDashboard,
  buildLearnerReport,
  buildPolygon,
}
