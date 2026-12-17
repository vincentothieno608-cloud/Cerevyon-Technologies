const { supabase } = require('../config/supabase')
module.exports = {
  list: (school_id, database = supabase) =>
    database.from('timetable_subjects').select('*').eq('school_id', school_id).order('name'),
  create: (d, database = supabase) =>
    database.from('timetable_subjects').insert(d).select().single(),
  update: (id, school_id, d, database = supabase) =>
    database
      .from('timetable_subjects')
      .update(d)
      .eq('id', id)
      .eq('school_id', school_id)
      .select()
      .single(),
  remove: (id, school_id, database = supabase) =>
    database.from('timetable_subjects').delete().eq('id', id).eq('school_id', school_id),
}
