const { supabase } = require('../config/supabase')
module.exports = {
  list: (school_id, database = supabase) =>
    database.from('time_slots').select('*').eq('school_id', school_id).order('start_time'),
  create: (d, database = supabase) => database.from('time_slots').insert(d).select().single(),
  update: (id, school_id, d, database = supabase) =>
    database.from('time_slots').update(d).eq('id', id).eq('school_id', school_id).select().single(),
  remove: (id, school_id, database = supabase) =>
    database.from('time_slots').delete().eq('id', id).eq('school_id', school_id),
}
