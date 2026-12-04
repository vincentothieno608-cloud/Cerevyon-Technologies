// src/services/academics/analytics/polygonService.js
// CEREVYON TECHNOLOGIES - Polygon Service
// FILE 28 in Analytics-Only list
// getPolygonData(admNo, mode) - Competencies / Subjects, Learner vs Stream Avg
// School = default from SchoolContext (set at registration) - NOT a dropdown.
// Database: Supabase ONLY - table: results
import { supabase } from '../../supabaseClient';
// If supabaseClient lives elsewhere, adjust import to match File 13 / 23 / 24 / 25 / 26 / 27.

const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
};

// Competency mapping - each subject feeds one or more competencies.
// Weights sum to 1 per competency group, so scores stay 0-100.
const COMPETENCY_MAP = {
  // Competency: [ { subjectKey, weight } ]
  Communication: [
    { key: 'english', weight: 0.5 },
    { key: 'kiswahili', weight: 0.5 },
  ],
  Numeracy: [
    { key: 'mathematics', weight: 0.6 },
    { key: 'e1', weight: 0.2 }, // Science / Business - numeric subjects
    { key: 'e2', weight: 0.2 },
  ],
  'Critical Thinking': [
    { key: 'mathematics', weight: 0.3 },
    { key: 'e1', weight: 0.3 },
    { key: 'e2', weight: 0.2 },
    { key: 'e3', weight: 0.2 },
  ],
  Creativity: [
    { key: 'e3', weight: 0.4 },
    { key: 'english', weight: 0.3 },
    { key: 'csl', weight: 0.3 },
  ],
  'Collaboration & Citizenship': [
    { key: 'csl', weight: 0.6 },
    { key: 'kiswahili', weight: 0.2 },
    { key: 'english', weight: 0.2 },
  ],
};

const SUBJECT_KEYS = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3'];

/**
 * getPolygonData(admNo, mode, { schoolId, academicYear, term, grade })
 * mode: 'subjects' | 'competencies'
 * Returns:
 * {
 *   learner: { admNo, name, pathway, stream },
 *   labels: ['English', ...] | ['Communication', ...],
 *   learnerScores: [78, 82, ...],   // 0-100
 *   streamScores: [72, 75, ...],    // 0-100, same stream
 *   gap: [ +6, +7, ... ],           // learner - stream
 *   subjectDetail: [{ key, label, learnerScore, streamScore }] // for Gap / Table
 * }
 */
export const getPolygonData = async (
  admNo,
  mode = 'subjects',
  { schoolId, academicYear, term, grade } = {}
) => {
  // 1. All rows for this school/year/term/grade - one fetch, split in code
  let query = supabase
    .from('results')
    .select('*')
    .eq('school_id', schoolId)
    .eq('academic_year', academicYear)
    .eq('term', term);
  if (grade) query = query.eq('grade', String(grade));
  const { data: rows, error } = await query;
  if (error) throw error;
  if (!rows || rows.length === 0) return null;

  const myRows = rows.filter((r) => r.adm_no === admNo);
  if (myRows.length === 0) return null;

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

  // 2. Learner scores by key
  const bySubject = new Map(myRows.map((r) => [r.subject, Number(r.marks)]));
  const learnerByKey = {};
  CBE_ORDER.forEach((subject, i) => {
    const v = bySubject.get(subject);
    learnerByKey[SUBJECT_KEYS[i]] = v !== undefined && !Number.isNaN(v) ? v : 0;
  });

  // 3. Stream averages by key - same stream only
  const streamRows = rows.filter((r) => r.stream === stream);
  const byAdmSubject = new Map();
  streamRows.forEach((r) => {
    if (!CBE_ORDER.includes(r.subject)) return;
    if (r.marks === null || r.marks === undefined) return;
    const key = `${r.adm_no}::${r.subject}`;
    byAdmSubject.set(key, Number(r.marks));
  });

  const streamByKey = {};
  CBE_ORDER.forEach((subject, i) => {
    const vals = [];
    const adms = [...new Set(streamRows.map((r) => r.adm_no))];
    adms.forEach((adm) => {
      const v = byAdmSubject.get(`${adm}::${subject}`);
      if (v !== undefined) vals.push(v);
    });
    streamByKey[SUBJECT_KEYS[i]] = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
  });

  // 4. Build axes by mode
  let labels = [];
  let learnerScores = [];
  let streamScores = [];
  let subjectDetail = [];

  if (mode === 'competencies') {
    Object.entries(COMPETENCY_MAP).forEach(([competency, parts]) => {
      const learner = parts.reduce((s, p) => s + (learnerByKey[p.key] || 0) * p.weight, 0);
      const streamAvg = parts.reduce((s, p) => s + (streamByKey[p.key] || 0) * p.weight, 0);
      labels.push(competency);
      learnerScores.push(Number(learner.toFixed(1)));
      streamScores.push(Number(streamAvg.toFixed(1)));
      subjectDetail.push({
        key: competency, label: competency,
        learnerScore: Number(learner.toFixed(1)),
        streamScore: Number(streamAvg.toFixed(1)),
      });
    });
  } else {
    // Default: subjects
    CBE_ORDER.forEach((subject, i) => {
      const k = SUBJECT_KEYS[i];
      labels.push(subject);
      learnerScores.push(Number((learnerByKey[k] || 0).toFixed(1)));
      streamScores.push(Number((streamByKey[k] || 0).toFixed(1)));
      subjectDetail.push({
        key: k, label: subject,
        learnerScore: Number((learnerByKey[k] || 0).toFixed(1)),
        streamScore: Number((streamByKey[k] || 0).toFixed(1)),
      });
    });
  }

  const gap = learnerScores.map((v, i) => Number((v - streamScores[i]).toFixed(1)));

  return {
    learner: { admNo, name: first.student_name, pathway, stream, grade: first.grade },
    mode: mode === 'competencies' ? 'competencies' : 'subjects',
    labels,
    learnerScores,
    streamScores,
    gap,
    subjectDetail,
    meta: { schoolId, academicYear, term, grade, stream },
  };
};

export default { getPolygonData };