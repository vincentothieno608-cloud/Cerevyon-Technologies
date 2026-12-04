// src/services/academics/analytics/rubricService.js
// CEREVYON TECHNOLOGIES - Rubric Service
// FILE 27 in Analytics-Only list
// getRubrics(), saveCustomRubric(), resetToDefault()
// Default CBE = LOCKED, never written. Custom = per-school, separate table.
// School = default from SchoolContext (set at registration) - NOT a dropdown.
// Database: Supabase ONLY - table: custom_rubrics
import { supabase } from '../../supabaseClient';
// If supabaseClient lives elsewhere, adjust import to match File 13 / 23 / 24 / 25 / 26.

// Default CBE - LOCKED. Must match File 11 + File 21 + src/utils/cbe.js
export const DEFAULT_RUBRICS = [
  { code: 'EE1', label: 'Exceeding Expectations 1', min: 90, max: 100, points: 8, al: 1 },
  { code: 'EE2', label: 'Exceeding Expectations 2', min: 75, max: 89, points: 7, al: 2 },
  { code: 'ME1', label: 'Meeting Expectations 1', min: 58, max: 74, points: 6, al: 3 },
  { code: 'ME2', label: 'Meeting Expectations 2', min: 41, max: 57, points: 5, al: 4 },
  { code: 'AE1', label: 'Approaching Expectations 1', min: 31, max: 40, points: 4, al: 5 },
  { code: 'AE2', label: 'Approaching Expectations 2', min: 21, max: 30, points: 3, al: 6 },
  { code: 'BE1', label: 'Below Expectations 1', min: 11, max: 20, points: 2, al: 7 },
  { code: 'BE2', label: 'Below Expectations 2', min: 0, max: 10, points: 1, al: 8 },
];

export const DEFAULT_NON_EXAMINED = [
  { code: 'EE', label: 'Exceeding Expectations' },
  { code: 'ME', label: 'Meeting Expectations' },
  { code: 'AE', label: 'Approaching Expectations' },
  { code: 'BE', label: 'Below Expectations' },
];

/**
 * getRubrics({ schoolId })
 * Returns: { defaultRubrics, customRubrics, activeRubricSet }
 * Default always returned. Custom loaded from Supabase for THIS school only.
 * If custom table / rows missing, custom = [] and active = 'default' - never crashes.
 */
export const getRubrics = async ({ schoolId } = {}) => {
  try {
    const { data, error } = await supabase
      .from('custom_rubrics')
      .select('*')
      .eq('school_id', schoolId)
      .order('max_marks', { ascending: false });
    if (error) throw error;

    const customRubrics = (data || []).map((r) => ({
      id: r.id,
      code: r.code,
      label: r.label,
      min: r.min_marks,
      max: r.max_marks,
      points: r.points,
      comment: r.comment || '',
      isActive: !!r.is_active,
      isCustom: true,
    }));

    const active = customRubrics.find((r) => r.isActive) ? 'custom' : 'default';
    return { defaultRubrics: DEFAULT_RUBRICS, customRubrics, activeRubricSet: active };
  } catch (e) {
    console.warn('[CEREVYON] getRubrics fallback to default:', e?.message);
    return { defaultRubrics: DEFAULT_RUBRICS, customRubrics: [], activeRubricSet: 'default' };
  }
};

/**
 * saveCustomRubric({ schoolId, rubric })
 * rubric: { id?, code, label, min, max, points, comment, isActive }
 * Upserts by (school_id, code) - one custom rubric per code per school.
 * Never touches DEFAULT_RUBRICS.
 */
export const saveCustomRubric = async ({ schoolId, rubric }) => {
  const payload = {
    school_id: schoolId,
    code: rubric.code.trim().toUpperCase(),
    label: rubric.label.trim(),
    min_marks: Number(rubric.min),
    max_marks: Number(rubric.max),
    points: Number(rubric.points),
    comment: rubric.comment?.trim() || '',
    is_active: !!rubric.isActive,
    updated_at: new Date().toISOString(),
  };

  // If editing, keep same row - use id if provided, else upsert by school+code
  let query;
  if (rubric.id && !String(rubric.id).startsWith('custom-')) {
    query = supabase.from('custom_rubrics').update(payload).eq('id', rubric.id).eq('school_id', schoolId).select().single();
  } else {
    query = supabase.from('custom_rubrics').upsert(payload, { onConflict: 'school_id,code' }).select().single();
  }

  const { data, error } = await query;
  if (error) throw error;

  return {
    id: data.id,
    code: data.code,
    label: data.label,
    min: data.min_marks,
    max: data.max_marks,
    points: data.points,
    comment: data.comment || '',
    isActive: !!data.is_active,
    isCustom: true,
  };
};

/**
 * deleteCustomRubric({ schoolId, id })
 * Deletes ONE custom rubric. Default CBE is never affected.
 */
export const deleteCustomRubric = async ({ schoolId, id }) => {
  const { error } = await supabase
    .from('custom_rubrics')
    .delete()
    .eq('school_id', schoolId)
    .eq('id', id);
  if (error) throw error;
  return true;
};

/**
 * setActiveCustomRubric({ schoolId, id })
 * Makes ONE custom rubric active, all others inactive, for this school.
 */
export const setActiveCustomRubric = async ({ schoolId, id }) => {
  // Deactivate all first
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

/**
 * resetToDefault({ schoolId })
 * Deletes ALL custom rubrics for this school. Default CBE remains.
 * Use when school wants pure CBE again.
 */
export const resetToDefault = async ({ schoolId }) => {
  const { error } = await supabase
    .from('custom_rubrics')
    .delete()
    .eq('school_id', schoolId);
  if (error) throw error;
  return { defaultRubrics: DEFAULT_RUBRICS, customRubrics: [], activeRubricSet: 'default' };
};

/**
 * getRubricForMarks(marks, { customRubrics, activeRubricSet })
 * Pure helper - no DB. Used by Result Entry / Report Card to map marks -> code/points/AL.
 */
export const getRubricForMarks = (marks, { customRubrics = [], activeRubricSet = 'default' } = {}) => {
  if (marks === '' || marks === null || marks === undefined) return null;
  const m = Number(marks);
  if (Number.isNaN(m)) return null;
  const list = activeRubricSet === 'custom' && customRubrics.length > 0 ? customRubrics : DEFAULT_RUBRICS;
  const match = list.find((r) => m >= Number(r.min) && m <= Number(r.max));
  if (!match) return null;
  return { ...match, al: match.al ?? Math.max(1, 9 - Number(match.points || 1)) };
};

export default {
  getRubrics, saveCustomRubric, deleteCustomRubric,
  setActiveCustomRubric, resetToDefault, getRubricForMarks,
  DEFAULT_RUBRICS, DEFAULT_NON_EXAMINED,
};