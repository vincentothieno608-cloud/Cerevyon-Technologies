// src/services/academics/analytics/analyticsService.js
// CEREVYON TECHNOLOGIES - Analytics Service
// FILE 23 in Analytics-Only list
// getAnalytics(), getPathwayAnalytics(), getSubjectAnalytics()
// School comes from SchoolContext (default, set at registration) - NOT a dropdown.
// Database: Supabase ONLY
import { supabase } from '../../supabaseClient';
// If your project keeps supabaseClient at src/services/supabaseClient.js (File 13 old path),
// change the import to: import { supabase } from '../../supabaseClient';
// If you moved it to src/services/academics/analytics/, use: import { supabase } from './supabaseClient';

// CBE - must match File 11 / File 21 / src/utils/cbe.js
const gradeToAL = (marks) => {
  if (marks === null || marks === undefined || marks === '') return null;
  const m = Number(marks);
  if (Number.isNaN(m)) return null;
  if (m >= 90) return 1;
  if (m >= 75) return 2;
  if (m >= 58) return 3;
  if (m >= 41) return 4;
  if (m >= 31) return 5;
  if (m >= 21) return 6;
  if (m >= 11) return 7;
  return 8;
};

const gradeToPoints = (al) => (al === null ? 0 : 9 - al); // AL 1 -> 8 pts, AL 8 -> 1 pt

const EXAM_SUBJECTS = [
  'English',
  'Kiswahili / KSL',
  'Mathematics - Core Mathematics',
  'Mathematics - Essential Mathematics',
  'Community Service Learning (CSL)',
  'Biology', 'Chemistry', 'Physics', 'Agriculture', 'Computer Studies',
  'History', 'Geography', 'Business Studies', 'Literature',
  'Music & Dance', 'Theatre & Film', 'Fine Art', 'Sports & Recreation',
];

// Fetch raw results for one school / year / term / grade - school is default, not selected
const fetchResults = async ({ schoolId, academicYear, term, grade }) => {
  let query = supabase
    .from('results')
    .select('*')
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term);
  if (grade && grade !== 'All') query = query.eq('grade', String(grade));
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
};

// Group DB rows (one per student per subject) -> one learner object with 7 examinable scores
const groupByLearner = (rows) => {
  const map = new Map();
  rows.forEach((row) => {
    if (!map.has(row.adm_no)) {
      map.set(row.adm_no, {
        admNo: row.adm_no,
        name: row.student_name,
        pathway: row.pathway,
        stream: row.stream,
        grade: row.grade,
        scores: {}, // subject -> marks
      });
    }
    const learner = map.get(row.adm_no);
    // Only examinable subjects count - non-examined are stored with rubric, marks = null
    if (EXAM_SUBJECTS.includes(row.subject) && row.marks !== null && row.marks !== undefined) {
      learner.scores[row.subject] = Number(row.marks);
    }
  });

  return Array.from(map.values()).map((l) => {
    const marks = Object.values(l.scores);
    const total = marks.reduce((s, m) => s + m, 0);
    const mean = marks.length ? total / marks.length : 0;
    const als = marks.map(gradeToAL).filter((a) => a !== null);
    const totalAL = als.reduce((s, a) => s + a, 0);
    const meanAL = als.length ? totalAL / als.length : 0;
    const points = als.reduce((s, a) => s + gradeToPoints(a), 0);
    return { ...l, total, mean, totalAL, meanAL, points, subjectCount: marks.length };
  });
};

// --- MAIN ---

/**
 * getAnalytics({ schoolId, academicYear, term, grade, stream, pathway })
 * Returns: KPIs + learners with Total / Mean / Mean AL / Position + rubric distribution
 */
export const getAnalytics = async ({ schoolId, academicYear, term, grade, stream, pathway } = {}) => {
  const rows = await fetchResults({ schoolId, academicYear, term, grade });
  let learners = groupByLearner(rows);

  if (stream && stream !== 'All') learners = learners.filter((l) => l.stream === stream);
  if (pathway && pathway !== 'All') learners = learners.filter((l) => l.pathway === pathway);

  // Position: Total desc, Mean AL asc tie-break
  const ranked = [...learners].sort((a, b) => b.total - a.total || a.meanAL - b.meanAL);
  let lastTotal = null;
  let lastPos = 0;
  ranked.forEach((l, i) => {
    const pos = l.total === lastTotal ? lastPos : i + 1;
    lastTotal = l.total; lastPos = pos; l.position = pos;
  });

  const totalLearners = ranked.length;
  const meanScore = totalLearners ? ranked.reduce((s, l) => s + l.mean, 0) / totalLearners : 0;
  const meanAL = totalLearners ? ranked.reduce((s, l) => s + l.meanAL, 0) / totalLearners : 0;
  // % at ME & Above = learners whose Mean AL <= 4 (ME2 or better)
  const atMEAbove = totalLearners
    ? (ranked.filter((l) => l.meanAL <= 4).length / totalLearners) * 100
    : 0;

  // Rubric distribution across ALL examinable entries
  const rubricCounts = { EE1: 0, EE2: 0, ME1: 0, ME2: 0, AE1: 0, AE2: 0, BE1: 0, BE2: 0 };
  const codeFor = (m) => {
    if (m >= 90) return 'EE1'; if (m >= 75) return 'EE2';
    if (m >= 58) return 'ME1'; if (m >= 41) return 'ME2';
    if (m >= 31) return 'AE1'; if (m >= 21) return 'AE2';
    if (m >= 11) return 'BE1'; return 'BE2';
  };
  rows.forEach((r) => {
    if (EXAM_SUBJECTS.includes(r.subject) && r.marks !== null && r.marks !== undefined) {
      rubricCounts[codeFor(Number(r.marks))]++;
    }
  });
  const totalEntries = Object.values(rubricCounts).reduce((s, v) => s + v, 0);
  const rubricDistribution = Object.entries(rubricCounts).map(([code, count]) => ({
    code, count, pct: totalEntries ? (count / totalEntries) * 100 : 0,
  }));

  // Top Stream = stream with highest mean
  const byStream = {};
  ranked.forEach((l) => {
    if (!byStream[l.stream]) byStream[l.stream] = [];
    byStream[l.stream].push(l.mean);
  });
  const topStream = Object.entries(byStream)
    .map(([streamName, means]) => ({ stream: streamName, mean: means.reduce((s, m) => s + m, 0) / means.length }))
    .sort((a, b) => b.mean - a.mean)[0] || null;

  return {
    kpis: {
      totalLearners,
      meanScore: Number(meanScore.toFixed(1)),
      meanAL: Number(meanAL.toFixed(2)),
      pctAtMEAbove: Number(atMEAbove.toFixed(1)),
      topStream: topStream?.stream || '-',
      topStreamMean: topStream ? Number(topStream.mean.toFixed(1)) : 0,
    },
    learners: ranked,
    rubricDistribution,
  };
};

/**
 * getPathwayAnalytics({ schoolId, academicYear, term, grade })
 * Returns: one row per pathway - learners, mean, meanAL, % at ME & Above, top learner
 */
export const getPathwayAnalytics = async ({ schoolId, academicYear, term, grade } = {}) => {
  const rows = await fetchResults({ schoolId, academicYear, term, grade });
  const learners = groupByLearner(rows);
  const pathways = ['STEM', 'Social Sciences', 'Arts & Sports Science'];

  return pathways.map((p) => {
    const list = learners.filter((l) => l.pathway === p);
    if (list.length === 0) {
      return { pathway: p, learners: 0, mean: 0, meanAL: 0, pctAtMEAbove: 0, topLearner: null };
    }
    const mean = list.reduce((s, l) => s + l.mean, 0) / list.length;
    const meanAL = list.reduce((s, l) => s + l.meanAL, 0) / list.length;
    const pctAtMEAbove = (list.filter((l) => l.meanAL <= 4).length / list.length) * 100;
    const topLearner = [...list].sort((a, b) => b.total - a.total)[0];
    return {
      pathway: p,
      learners: list.length,
      mean: Number(mean.toFixed(1)),
      meanAL: Number(meanAL.toFixed(2)),
      pctAtMEAbove: Number(pctAtMEAbove.toFixed(1)),
      topLearner: { admNo: topLearner.admNo, name: topLearner.name, mean: Number(topLearner.mean.toFixed(1)) },
    };
  });
};

/**
 * getSubjectAnalytics({ schoolId, academicYear, term, grade })
 * Returns: one row per subject - entries, mean, meanAL, % EE/ME/AE/BE, top learner
 */
export const getSubjectAnalytics = async ({ schoolId, academicYear, term, grade } = {}) => {
  const rows = await fetchResults({ schoolId, academicYear, term, grade });
  const bySubject = {};

  rows.forEach((r) => {
    if (!EXAM_SUBJECTS.includes(r.subject)) return;
    if (r.marks === null || r.marks === undefined) return;
    if (!bySubject[r.subject]) bySubject[r.subject] = [];
    bySubject[r.subject].push({ marks: Number(r.marks), admNo: r.adm_no, name: r.student_name });
  });

  return Object.entries(bySubject).map(([subject, entries]) => {
    const mean = entries.reduce((s, e) => s + e.marks, 0) / entries.length;
    const als = entries.map((e) => gradeToAL(e.marks));
    const meanAL = als.reduce((s, a) => s + a, 0) / als.length;
    const pct = (fn) => (entries.filter(fn).length / entries.length) * 100;
    const top = [...entries].sort((a, b) => b.marks - a.marks)[0];
    return {
      subject,
      entries: entries.length,
      mean: Number(mean.toFixed(1)),
      meanAL: Number(meanAL.toFixed(2)),
      pctEE: Number(pct((e) => e.marks >= 75).toFixed(1)),
      pctME: Number(pct((e) => e.marks >= 41 && e.marks < 75).toFixed(1)),
      pctAE: Number(pct((e) => e.marks >= 21 && e.marks < 41).toFixed(1)),
      pctBE: Number(pct((e) => e.marks < 21).toFixed(1)),
      topLearner: { admNo: top.admNo, name: top.name, marks: top.marks },
    };
  }).sort((a, b) => b.mean - a.mean);
};

export default { getAnalytics, getPathwayAnalytics, getSubjectAnalytics };