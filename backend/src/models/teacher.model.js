const { supabase } = require('../config/supabase')
module.exports = {
  list: (school_id, database = supabase) =>
    database.from('timetable_teachers').select('*').eq('school_id', school_id).order('full_name'),
  create: (d, database = supabase) =>
    database.from('timetable_teachers').insert(d).select().single(),
  update: (id, school_id, d, database = supabase) =>
    database
      .from('timetable_teachers')
      .update(d)
      .eq('id', id)
      .eq('school_id', school_id)
      .select()
      .single(),
  remove: (id, school_id, database = supabase) =>
    database.from('timetable_teachers').delete().eq('id', id).eq('school_id', school_id),
}
