import { supabase } from './supabaseClient'
export const normalizeKePhone = (phone) => {
  let p = String(phone || '').replace(/[^0-9]/g, '')
  if (p.startsWith('0')) p = '254' + p.slice(1)
  if (p.startsWith('+254')) p = p.slice(1)
  if (p.length === 9) p = '254' + p
  return p
}
export const buildWhatsAppText = (schoolName, title, message) =>
  `${schoolName}\n\n*${title}*\n\n${message}\n\n- Powered by CEREVYON TECHNOLOGIES`
export const openWhatsApp = (phone, schoolName, title, message) => {
  const text = encodeURIComponent(buildWhatsAppText(schoolName, title, message))
  window.open(`https://wa.me/${normalizeKePhone(phone)}?text=${text}`, '_blank')
}
export const getAnnouncements = async () => {
  const { data, error } = await supabase
    .from('announcements')
    .select('*, announcement_recipients(*)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}
export const createAnnouncement = async (payload, recipients) => {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (schoolError) throw schoolError
  if (!school) throw new Error('No school is associated with this account.')
  const { data, error } = await supabase
    .from('announcements')
    .insert([{ school_id: school.id, created_by: user.id, status: 'Draft', ...payload }])
    .select()
    .single()
  if (error) throw error
  if (recipients?.length) {
    const rows = recipients.map((r) => ({
      school_id: school.id,
      announcement_id: data.id,
      parent_id: r.parent_id || null,
      staff_id: r.staff_id || null,
      phone: r.phone,
      name: r.name,
      status: 'Draft',
    }))
    const { error: e2 } = await supabase.from('announcement_recipients').insert(rows)
    if (e2) throw e2
  }
  return data
}
export const markOpenedInWhatsApp = async (id) => {
  const { error } = await supabase
    .from('announcements')
    .update({ status: 'Opened in WhatsApp' })
    .eq('id', id)
  if (error) throw error
}
export const duplicateAnnouncement = async (a) => {
  const { id, created_at, announcement_recipients, ...rest } = a
  await supabase
    .from('announcements')
    .insert([{ ...rest, title: rest.title + ' (Copy)', status: 'Draft' }])
}
export const deleteAnnouncement = async (id) => {
  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw error
  return true
}
