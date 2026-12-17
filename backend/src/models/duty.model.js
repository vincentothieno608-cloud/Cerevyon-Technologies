const { supabase } = require('../config/supabase')
module.exports = {
  list: (school_id, category, database = supabase) => {
    let q = database.from('staff_duties').select('*').eq('school_id', school_id)
    if (category) q = q.eq('category', category)
    return q.order('day').order('start_time')
  },
  create: (d, database = supabase) => database.from('staff_duties').insert(d).select().single(),
  update: (id, school_id, d, database = supabase) =>
    database
      .from('staff_duties')
      .update(d)
      .eq('id', id)
      .eq('school_id', school_id)
      .select()
      .single(),
  remove: (id, school_id, database = supabase) =>
    database.from('staff_duties').delete().eq('id', id).eq('school_id', school_id),
}
