// models/analytics/result.model.js
// CEREVYON TECHNOLOGIES - Result Model
// Analytics ONLY. Supabase ONLY. No MongoDB.
// Table: results
// Uses your tree: database/supabase.js
const { supabase } = require('../../database/supabase');

// Apply filters to any query - school_id is ALWAYS required
const applyFilters = (query, { schoolId, academicYear, term, classLabel, grade, stream }) => {
  let q = query.eq('school_id', schoolId);
  if (academicYear) q = q.eq('academic_year', academicYear);
  if (term) q = q.eq('term', term);
  if (classLabel) q = q.eq('class_label', classLabel);
  if (grade) q = q.eq('grade', String(grade));
  if (stream) q = q.eq('stream', stream);
  return q;
};

/**
 * findByFilters({ schoolId, academicYear, term, classLabel, grade, stream })
 * Returns raw DB rows - 10 rows per learner.
 * Controller + Service group them into 1 learner object.
 */
exports.findByFilters = async (filters) => {
  const database = filters.database || supabase;
  const { data, error } = await applyFilters(
    database.from('results').select('*'),
    filters
  ).order('adm_no', { ascending: true });
  if (error) throw error;
  return data || [];
};

/**
 * upsertMany(rows)
 * Upserts 10 rows per learner.
 * onConflict MUST match unique constraint in database/migrations/003_create_results.sql:
 *   UNIQUE (school_id, academic_year, term, class_label, adm_no, subject)
 */
exports.upsertMany = async (rows, database = supabase) => {
  const { data, error } = await database
    .from('results')
    .upsert(rows, { onConflict: 'school_id,academic_year,term,class_label,adm_no,subject' })
    .select();
  if (error) throw error;
  return data || [];
};

/**
 * deleteByAdm({ schoolId, admNo, academicYear, term, classLabel })
 * Deletes all 10 rows for one learner in one class/term.
 */
exports.deleteByAdm = async ({ schoolId, admNo, academicYear, term, classLabel, database = supabase }) => {
  const { error } = await applyFilters(
    database.from('results').delete(),
    { schoolId, academicYear, term, classLabel }
  ).eq('adm_no', admNo);
  if (error) throw error;
  return true;
};

/**
 * getStatus({ schoolId, academicYear, term, classLabel })
 * Returns 'Not Started' | 'Draft' | 'Final'
 * Used to lock editing after Final submit.
 */
exports.getStatus = async (filters) => {
  const database = filters.database || supabase;
  const { data, error } = await applyFilters(
    database.from('results').select('status'),
    filters
  ).limit(1);
  if (error) throw error;
  if (!data || data.length === 0) return 'Not Started';
  return data[0].status || 'Draft';
};