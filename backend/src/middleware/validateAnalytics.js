// middleware/validateAnalytics.js
// CEREVYON TECHNOLOGIES - Analytics Validation
// Analytics ONLY. Runs before Controller.
// If validation fails, Controller never runs.

const VALID_PATHWAYS = ['STEM', 'Social Sciences', 'Arts & Sports Science'];
const EXAM_KEYS = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3'];
const VALID_RUBRICS = [
  'Exceeding Expectations',
  'Meeting Expectations',
  'Approaching Expectations',
  'Below Expectations',
];

/**
 * validateAdmNo - for /report/:admNo, /polygon/:admNo, DELETE /results/:admNo
 */
exports.validateAdmNo = (req, res, next) => {
  const admNo = req.params.admNo?.trim();
  if (!admNo) return res.status(400).json({ error: 'Adm No is required' });
  req.params.admNo = admNo;
  next();
};

/**
 * validateResultEntry - for POST /results
 * Body: { students: [...], meta: { academicYear, term, classLabel, ... }, isFinal }
 */
exports.validateResultEntry = (req, res, next) => {
  const { students, meta } = req.body || {};

  if (!Array.isArray(students) || students.length === 0) {
    return res.status(400).json({ error: 'students array is required and cannot be empty' });
  }

  if (!meta?.academicYear || !meta?.term || !meta?.classLabel) {
    return res.status(400).json({ error: 'academicYear, term and classLabel are required in meta' });
  }

  for (const s of students) {
    if (!s.name?.trim()) {
      return res.status(400).json({ error: `Student with Adm ${s.adm || '(no Adm)'} is missing a name` });
    }
    if (!s.adm?.trim()) {
      return res.status(400).json({ error: `Student ${s.name} is missing Adm No` });
    }
    if (!VALID_PATHWAYS.includes(s.pathway)) {
      return res.status(400).json({
        error: `Invalid pathway for ${s.name} (${s.adm}) - must be STEM, Social Sciences, or Arts & Sports Science`,
      });
    }

    // Exam marks 0-100
    for (const k of EXAM_KEYS) {
      const v = s.marks?.[k];
      if (v !== '' && v !== null && v !== undefined) {
        const n = Number(v);
        if (Number.isNaN(n) || n < 0 || n > 100) {
          return res.status(400).json({
            error: `Invalid marks for ${s.name} (${s.adm}) - ${k} must be 0-100`,
          });
        }
      }
    }

    // Non-examined rubrics - must be one of 4 CBE rubrics
    for (const k of ['pe', 'ict', 'pastoral']) {
      const r = s.rubrics?.[k];
      if (r && !VALID_RUBRICS.includes(r)) {
        return res.status(400).json({
          error: `Invalid rubric for ${s.name} (${s.adm}) - ${k} must be EE, ME, AE or BE`,
        });
      }
    }
  }

  next();
};

/**
 * validateCustomRubric - for POST /rubrics
 * Body: { rubric: { code, label, min, max, points } }
 */
exports.validateCustomRubric = (req, res, next) => {
  const r = req.body?.rubric;
  if (!r) return res.status(400).json({ error: 'rubric object is required' });
  if (!r.code?.trim()) return res.status(400).json({ error: 'Rubric code is required' });
  if (!r.label?.trim()) return res.status(400).json({ error: 'Rubric label is required' });

  const min = Number(r.min);
  const max = Number(r.max);
  if (Number.isNaN(min) || Number.isNaN(max)) {
    return res.status(400).json({ error: 'Rubric min and max must be numbers' });
  }
  if (min < 0 || max > 100 || min >= max) {
    return res.status(400).json({ error: 'Rubric range must be 0-100 and min < max' });
  }
  if (Number.isNaN(Number(r.points))) {
    return res.status(400).json({ error: 'Rubric points must be a number' });
  }

  next();
};