import { supabase } from './supabaseClient'

export async function getLinkedStudents() {
  const { data, error } = await supabase
    .from('students')
    .select(
      'id, school_id, full_name, adm_no, pathway, status, classes(name, grade), streams(name)',
    )
    .order('full_name')
  if (error) throw new Error(error.message || 'Unable to load verified student links.')
  return data || []
}

export async function getPublishedResults(student) {
  const { data, error } = await supabase
    .from('results')
    .select('academic_year, term, class_label, subject, marks, rubric, status')
    .eq('school_id', student.school_id)
    .eq('adm_no', student.adm_no)
    .eq('status', 'Final')
    .order('academic_year', { ascending: false })
  if (error) throw new Error(error.message || 'Unable to load published student results.')
  return data || []
}
