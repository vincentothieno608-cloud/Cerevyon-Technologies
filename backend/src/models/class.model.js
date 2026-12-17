const { supabase } = require('../config/supabase')
module.exports = {
  list: (school_id, database = supabase) =>
    database.from('timetable_classes').select('*').eq('school_id', school_id).order('grade'),
  create: (d, database = supabase) =>
    database.from('timetable_classes').insert(d).select().single(),
  update: (id, school_id, d, database = supabase) =>
    database
      .from('timetable_classes')
      .update(d)
      .eq('id', id)
      .eq('school_id', school_id)
      .select()
      .single(),
  remove: (id, school_id, database = supabase) =>
    database.from('timetable_classes').delete().eq('id', id).eq('school_id', school_id),
}
