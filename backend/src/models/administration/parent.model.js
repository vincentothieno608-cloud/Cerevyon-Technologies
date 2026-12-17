const { supabase } = require('../../config/supabase')
exports.list = async (schoolId) => {
  const { data, error } = await supabase
    .from('parents')
    .select('*, student_parents(students(full_name,adm_no))')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
