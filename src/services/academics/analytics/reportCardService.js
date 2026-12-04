// src/services/academics/analytics/reportCardService.js
// CEREVYON TECHNOLOGIES - Report Card Service
// FILE 26 in Analytics-Only list
// getLearnerReport(admNo)
// School = default from SchoolContext (set at registration) - NOT a dropdown.
// Database: Supabase ONLY - table: results
import { supabase } from '../../supabaseClient';
// If supabaseClient lives elsewhere, adjust import to match File 13 / 23 / 24 / 25.

const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
};

const gradeToAL = (marks) => {
  if (marks === null || marks === undefined || marks === '') return null;
  const m = Number(marks);
  if (Number.isNaN(m)) return null;
  if (m >= 90) return 1; if (m >= 75) return 2;
  if (m >= 58) return 3; if (m >= 41) return 4;
  if (m >= 31) return 5; if (m >= 21) return 6;
  if (m >= 11) return 7; return 8;
};

const gradeToCode = (marks) => {
  const al = gradeToAL(marks);
  return { 1: 'EE1', 2: 'EE2', 3: 'ME1', 4: 'ME2', 5: 'AE1', 6: 'AE2', 7: 'BE1', 8: 'BE2' }[al] || '-';
};

const gradeToPoints = (al) => (al === null ? 0 : 9 - al);

/**
 * getLearnerReport(admNo, { schoolId, academicYear, term, grade })
 * Returns full Report Card object for File 18 ReportCardPage + File 8 ReportCard:
 * {
 *   learner, results[7], nonExamined[3],
 *   totals: { total, totalAL, mean, meanAL, points },
 *   positions: { overall, stream, pathway, totalLearners, ... },
 *   streamAvg: { english, kiswahili, mathematics, csl, e1, e2, e3 },
 *   gapItems: [{ key, label, learnerScore, streamScore }]
 * }
 */
export const getLearnerReport = async (admNo, { schoolId, academicYear, term, grade } = {}) => {
  // 1. This learner's rows
  let q = supabase
    .from('results')
    .select('*')
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term)
    .eq('adm_no', admNo);
  if (grade) q = q.eq('grade', String(grade));
  const { data: myRows, error } = await q;
  if (error) throw error;
  if (!myRows || myRows.length === 0) return null;

  const first = myRows[0];
  const pathway = first.pathway;
  const stream = first.stream;
  const electives = ELECTIVES_BY_PATHWAY[pathway] || ELECTIVES_BY_PATHWAY.STEM;
  const maths = pathway === 'STEM'
    ? 'Mathematics - Core Mathematics'
    : 'Mathematics - Essential Mathematics';

  const CBE_ORDER = [
    'English', 'Kiswahili / KSL', maths, 'Community Service Learning (CSL)',
    electives[0], electives[1], electives[2],
  ];
  const NON_EXAMINED_ORDER = [
    'Physical Education (PE)', 'ICT Skills', 'Pastoral / Religious Instruction',
  ];

  const bySubject = new Map(myRows.map((r) => [r.subject, r]));

  const results = CBE_ORDER.map((subject) => {
    const row = bySubject.get(subject);
    const marks = row?.marks ?? null;
    const al = gradeToAL(marks);
    return {
      subject,
      marks: marks === null ? null : Number(marks),
      grade: marks === null ? '-' : gradeToCode(marks),
      points: gradeToPoints(al),
      al: al ?? '-',
    };
  });

  const nonExamined = NON_EXAMINED_ORDER.map((subject) => {
    const row = bySubject.get(subject);
    const rubric = row?.rubric || 'Meeting Expectations';
    const code = rubric.startsWith('Exceeding') ? 'EE'
      : rubric.startsWith('Meeting') ? 'ME'
      : rubric.startsWith('Approaching') ? 'AE' : 'BE';
    return { subject, rubric, code };
  });

  // Totals - Rows 1-7 examinable ONLY
  const scored = results.filter((r) => r.marks !== null);
  const total = scored.reduce((s, r) => s + r.marks, 0);
  const totalAL = scored.reduce((s, r) => s + (r.al === '-' ? 0 : r.al), 0);
  const mean = scored.length ? total / scored.length : 0;
  const meanAL = scored.length ? totalAL / scored.length : 0;
  const points = scored.reduce((s, r) => s + r.points, 0);

  // 2. All learners in same school/year/term/grade - for positions + stream avg
  let allQ = supabase
    .from('results')
    .select('*')
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term);
  if (grade) allQ = allQ.eq('grade', String(grade));
  const { data: allRows, error: allError } = await allQ;
  if (allError) throw allError;

  // Group all learners -> total per learner
  const totalsByAdm = new Map();
  const scoresByAdm = new Map();
  (allRows || []).forEach((r) => {
    if (!totalsByAdm.has(r.adm_no)) {
      totalsByAdm.set(r.adm_no, { admNo: r.adm_no, pathway: r.pathway, stream: r.stream, total: 0, totalAL: 0, count: 0 });
      scoresByAdm.set(r.adm_no, {});
    }
    const t = totalsByAdm.get(r.adm_no);
    if (r.marks !== null && r.marks !== undefined && CBE_ORDER.includes(r.subject)) {
      t.total += Number(r.marks);
      t.totalAL += gradeToAL(r.marks) || 0;
      t.count += 1;
      scoresByAdm.get(r.adm_no)[r.subject] = Number(r.marks);
    }
  });

  const allTotals = Array.from(totalsByAdm.values()).map((t) => ({
    ...t,
    meanAL: t.count ? t.totalAL / t.count : 0,
  }));

  // Position helper: Total desc, Mean AL asc tie-break, ties share position
  const positionIn = (list, targetAdm) => {
    const sorted = [...list].sort((a, b) => b.total - a.total || a.meanAL - b.meanAL);
    let lastTotal = null; let lastPos = 0;
    for (let i = 0; i < sorted.length; i++) {
      const pos = sorted[i].total === lastTotal ? lastPos : i + 1;
      lastTotal = sorted[i].total; lastPos = pos;
      if (sorted[i].admNo === targetAdm) return pos;
    }
    return null;
  };

  const overallPosition = positionIn(allTotals, admNo);
  const pathwayPosition = positionIn(allTotals.filter((t) => t.pathway === pathway), admNo);
  const streamPosition = positionIn(allTotals.filter((t) => t.stream === stream), admNo);

  // Stream averages per CBE subject (same stream, for Polygon + Gap)
  const streamLearners = allTotals.filter((t) => t.stream === stream);
  const streamAvgBySubject = {};
  CBE_ORDER.forEach((subject) => {
    const vals = streamLearners
      .map((t) => scoresByAdm.get(t.admNo)?.[subject])
      .filter((v) => v !== undefined);
    streamAvgBySubject[subject] = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
  });

  // Polygon / Gap keys: english, kiswahili, mathematics, csl, e1, e2, e3
  const keys = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3'];
  const streamAvg = {};
  const gapItems = [];
  CBE_ORDER.forEach((subject, i) => {
    const k = keys[i];
    streamAvg[k] = Number((streamAvgBySubject[subject] || 0).toFixed(1));
    gapItems.push({
      key: k,
      label: subject,
      learnerScore: results[i].marks ?? 0,
      streamScore: streamAvg[k],
    });
  });

  return {
    learner: {
      admNo, name: first.student_name, pathway, stream, grade: first.grade,
      schoolAdmNo: first.adm_no, // Replace with school-based Adm No (e.g. ECS/2026/001) if stored separately
      classLabel: first.class_label,
    },
    results,
    nonExamined,
    totals: {
      total, totalAL,
      mean: Number(mean.toFixed(1)),
      meanAL: Number(meanAL.toFixed(2)),
      points,
    },
    positions: {
      overall: overallPosition,
      pathway: pathwayPosition,
      stream: streamPosition,
      totalLearners: allTotals.length,
      pathwayLearners: allTotals.filter((t) => t.pathway === pathway).length,
      streamLearners: streamLearners.length,
    },
    streamAvg,
    gapItems,
    meta: { schoolId, academicYear, term, grade },
  };
};

export default { getLearnerReport };