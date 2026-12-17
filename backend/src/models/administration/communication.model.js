const { supabase } = require('../../config/supabase')
exports.create = async (schoolId, userId, p, recipients = []) => {
  const { data, error } = await supabase
    .from('announcements')
    .insert([{ school_id: schoolId, created_by: userId, status: 'Draft', ...p }])
    .select()
    .single()
  if (error) throw error
  if (recipients.length) {
    const rows = recipients.map((r) => ({
      school_id: schoolId,
      announcement_id: data.id,
      parent_id: r.parent_id || null,
      staff_id: r.staff_id || null,
      phone: r.phone,
      name: r.name,
    }))
    const { error: e2 } = await supabase.from('announcement_recipients').insert(rows)
    if (e2) throw e2
  }
  return data
}
exports.list = async (schoolId) => {
  const { data, error } = await supabase
    .from('announcements')
    .select('*, announcement_recipients(*)')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
exports.markOpened = async (schoolId, id) => {
  const { error } = await supabase
    .from('announcements')
    .update({ status: 'Opened in WhatsApp' })
    .eq('id', id)
    .eq('school_id', schoolId)
  if (error) throw error
}
