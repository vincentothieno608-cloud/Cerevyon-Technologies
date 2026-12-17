const { supabase } = require('../config/supabase')
module.exports = {
  list: (school_id, database = supabase) =>
    database.from('timetable_constraints').select('*').eq('school_id', school_id),
  upsert: (d, database = supabase) =>
    database
      .from('timetable_constraints')
      .upsert(d, { onConflict: 'school_id,key' })
      .select()
      .single(),
}
