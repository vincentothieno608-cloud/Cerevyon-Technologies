// src/services/academics/analytics/rankingService.js
// CEREVYON TECHNOLOGIES - Ranking Service
// FILE 24 in Analytics-Only list
// getRankings(), getRankingsByPathway(), getRankingsByStream()
// School = default from SchoolContext (set at registration) - NOT a dropdown.
// Database: Supabase ONLY
import { supabase } from '../../supabaseClient';
// If supabaseClient lives elsewhere in your project, adjust this import to match File 13 / File 23.

const EXAM_SUBJECTS = [
  'English', 'Kiswahili / KSL',
  'Mathematics - Core Mathematics', 'Mathematics - Essential Mathematics',
  'Community Service Learning (CSL)',
  'Biology', 'Chemistry', 'Physics', 'Agriculture', 'Computer Studies',
  'History', 'Geography', 'Business Studies', 'Literature',
  'Music & Dance', 'Theatre & Film', 'Fine Art', 'Sports & Recreation',
];

const gradeToAL = (marks) => {
  if (marks === null || marks === undefined || marks === '') return null;
  const m = Number(marks);
  if (Number.isNaN(m)) return null;
  if (m >= 90) return 1; if (m >= 75) return 2;
  if (m >= 58) return 3; if (m >= 41) return 4;
  if (m >= 31) return 5; if (m >= 21) return 6;
  if (m >= 11) return 7; return 8;
};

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

const groupByLearner = (rows) => {
  const map = new Map();
  rows.forEach((row) => {
    if (!map.has(row.adm_no)) {
      map.set(row.adm_no, {
        admNo: row.adm_no, name: row.student_name,
        pathway: row.pathway, stream: row.stream, grade: row.grade,
        scores: {},
      });
    }
    const l = map.get(row.adm_no);
    if (EXAM_SUBJECTS.includes(row.subject) && row.marks !== null && row.marks !== undefined) {
      l.scores[row.subject] = Number(row.marks);
    }
  });
  return Array.from(map.values()).map((l) => {
    const marks = Object.values(l.scores);
    const total = marks.reduce((s, m) => s + m, 0);
    const mean = marks.length ? total / marks.length : 0;
    const als = marks.map(gradeToAL).filter((a) => a !== null);
    const totalAL = als.reduce((s, a) => s + a, 0);
    const meanAL = als.length ? totalAL / als.length : 0;
    return { ...l, total, mean: Number(mean.toFixed(1)), totalAL, meanAL: Number(meanAL.toFixed(2)), subjectCount: marks.length };
  });
};

// Assign position with ties: same Total = same position, next position skips
const assignPositions = (list, positionKey = 'position') => {
  const sorted = [...list].sort((a, b) => b.total - a.total || a.meanAL - b.meanAL);
  let lastTotal = null;
  let lastPos = 0;
  return sorted.map((l, i) => {
    const pos = l.total === lastTotal ? lastPos : i + 1;
    lastTotal = l.total; lastPos = pos;
    return { ...l, [positionKey]: pos };
  });
};

/**
 * getRankings({ schoolId, academicYear, term, grade, stream, pathway })
 * Overall ranking. Optional stream / pathway filters narrow the list, position re-calculated.
 */
export const getRankings = async ({ schoolId, academicYear, term, grade, stream, pathway } = {}) => {
  const rows = await fetchResults({ schoolId, academicYear, term, grade });
  let learners = groupByLearner(rows);
  if (stream && stream !== 'All') learners = learners.filter((l) => l.stream === stream);
  if (pathway && pathway !== 'All') learners = learners.filter((l) => l.pathway === pathway);
  return assignPositions(learners, 'position');
};

/**
 * getRankingsByPathway({ schoolId, academicYear, term, grade })
 * Returns: { STEM: [...ranked], 'Social Sciences': [...], 'Arts & Sports Science': [...] }
 * Each list has its own pathwayPosition (1 = top in that pathway).
 */
export const getRankingsByPathway = async ({ schoolId, academicYear, term, grade } = {}) => {
  const rows = await fetchResults({ schoolId, academicYear, term, grade });
  const learners = groupByLearner(rows);
  const pathways = ['STEM', 'Social Sciences', 'Arts & Sports Science'];
  const out = {};
  pathways.forEach((p) => {
    const list = learners.filter((l) => l.pathway === p);
    out[p] = assignPositions(list, 'pathwayPosition');
  });
  return out;
};

/**
 * getRankingsByStream({ schoolId, academicYear, term, grade })
 * Returns: { '10A': [...ranked], '10B': [...], ... }
 * Each list has its own streamPosition (1 = top in that stream).
 */
export const getRankingsByStream = async ({ schoolId, academicYear, term, grade } = {}) => {
  const rows = await fetchResults({ schoolId, academicYear, term, grade });
  const learners = groupByLearner(rows);
  const streams = [...new Set(learners.map((l) => l.stream))].sort();
  const out = {};
  streams.forEach((s) => {
    const list = learners.filter((l) => l.stream === s);
    out[s] = assignPositions(list, 'streamPosition');
  });
  return out;
};

/**
 * getAllPositions(admNo, { schoolId, academicYear, term, grade })
 * Convenience for Report Card: Overall + Pathway + Stream position for ONE learner.
 */
export const getAllPositions = async (admNo, { schoolId, academicYear, term, grade } = {}) => {
  const [overall, byPathway, byStream] = await Promise.all([
    getRankings({ schoolId, academicYear, term, grade }),
    getRankingsByPathway({ schoolId, academicYear, term, grade }),
    getRankingsByStream({ schoolId, academicYear, term, grade }),
  ]);
  const learner = overall.find((l) => l.admNo === admNo);
  if (!learner) return null;
  const pathwayList = byPathway[learner.pathway] || [];
  const streamList = byStream[learner.stream] || [];
  return {
    ...learner,
    overallPosition: learner.position,
    pathwayPosition: pathwayList.find((l) => l.admNo === admNo)?.pathwayPosition || null,
    streamPosition: streamList.find((l) => l.admNo === admNo)?.streamPosition || null,
    totalLearners: overall.length,
    pathwayLearners: pathwayList.length,
    streamLearners: streamList.length,
  };
};

export default { getRankings, getRankingsByPathway, getRankingsByStream, getAllPositions };