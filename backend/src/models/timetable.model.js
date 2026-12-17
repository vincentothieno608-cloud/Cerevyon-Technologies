const { supabase } = require('../config/supabase')
const TABLE = 'timetables'
module.exports = {
  list: (school_id, database = supabase) =>
    database
      .from(TABLE)
      .select('*')
      .eq('school_id', school_id)
      .order('updated_at', { ascending: false }),
  get: (id, school_id, database = supabase) =>
    database.from(TABLE).select('*').eq('id', id).eq('school_id', school_id).single(),
  create: (data, database = supabase) => database.from(TABLE).insert(data).select().single(),
  update: (id, school_id, data, database = supabase) =>
    database
      .from(TABLE)
      .update({ ...data, updated_at: new Date() })
      .eq('id', id)
      .eq('school_id', school_id)
      .select()
      .single(),
  remove: (id, school_id, database = supabase) =>
    database.from(TABLE).delete().eq('id', id).eq('school_id', school_id),
}
