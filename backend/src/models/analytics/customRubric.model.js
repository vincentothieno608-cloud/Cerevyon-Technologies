// models/analytics/customRubric.model.js
// CEREVYON TECHNOLOGIES - Custom Rubric Model
// Analytics ONLY. Supabase ONLY. No 【entity-MongoDB¦canonical_name=MongoDB】.
// Table: custom_rubrics - CUSTOM ONLY. Default CBE is in utils/cbe.js, never here.
// Uses your tree: database/supabase.js
const { supabase } = require('../../database/supabase');

// DB row -> frontend shape
const toFrontend = (r) => ({
  id: r.id,
  code: r.code,
  label: r.label,
  min: r.min_marks,
  max: r.max_marks,
  points: r.points,
  comment: r.comment || '',
  isActive: !!r.is_active,
  isCustom: true,
});

/**
 * findBySchool(schoolId)
 * Returns custom rubrics for THIS school only, highest max first.
 */
exports.findBySchool = async (schoolId) => {
  const { data, error } = await supabase
    .from('custom_rubrics')
    .select('*')
    .eq('school_id', schoolId)
    .order('max_marks', { ascending: false });
  if (error) throw error;
  return (data || []).map(toFrontend);
};

/**
 * upsert({ schoolId, id?, code, label, min, max, points, comment, isActive })
 * If id given -> update that row.
 * If no id -> upsert by (school_id, code) - one custom rubric per code per school.
 * Never touches Default CBE.
 */
exports.upsert = async ({ schoolId, id, code, label, min, max, points, comment, isActive }) => {
  const payload = {
    school_id: schoolId,
    code: String(code).trim().toUpperCase(),
    label: String(label).trim(),
    min_marks: Number(min),
    max_marks: Number(max),
    points: Number(points),
    comment: comment?.trim() || '',
    is_active: !!isActive,
    updated_at: new Date().toISOString(),
  };

  let query;
  if (id) {
    query = supabase
      .from('custom_rubrics')
      .update(payload)
      .eq('id', id)
      .eq('school_id', schoolId)
      .select()
      .single();
  } else {
    query = supabase
      .from('custom_rubrics')
      .upsert(payload, { onConflict: 'school_id,code' })
      .select()
      .single();
  }

  const { data, error } = await query;
  if (error) throw error;
  return toFrontend(data);
};

/**
 * deleteOne({ schoolId, id })
 * Deletes ONE custom rubric. Default CBE is never affected.
 */
exports.deleteOne = async ({ schoolId, id }) => {
  const { error } = await supabase
    .from('custom_rubrics')
    .delete()
    .eq('school_id', schoolId)
    .eq('id', id);
  if (error) throw error;
  return true;
};

/**
 * deleteAllForSchool(schoolId)
 * Deletes ALL custom rubrics for this school. Back to pure Default CBE.
 */
exports.deleteAllForSchool = async (schoolId) => {
  const { error } = await supabase
    .from('custom_rubrics')
    .delete()
    .eq('school_id', schoolId);
  if (error) throw error;
  return true;
};

/**
 * setActive({ schoolId, id })
 * Deactivates all custom for this school, then activates one.
 * If id is null/undefined -> all inactive = Default CBE active.
 */
exports.setActive = async ({ schoolId, id }) => {
  const { error: offError } = await supabase
    .from('custom_rubrics')
    .update({ is_active: false })
    .eq('school_id', schoolId);
  if (offError) throw offError;

  if (id) {
    const { error } = await supabase
      .from('custom_rubrics')
      .update({ is_active: true })
      .eq('school_id', schoolId)
      .eq('id', id);
    if (error) throw error;
  }
  return true;
};