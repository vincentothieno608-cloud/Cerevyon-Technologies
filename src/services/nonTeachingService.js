// nonTeachingService.js — Non-Teaching Staff Portal (Phase 2).
// Staff see their own record (area of work) and their duties from the
// existing staff_duties table (category 'Non-Teaching'), plus announcements.
import { supabase } from './supabaseClient'

export async function getMyStaffRecord() {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('You must be signed in.')
  const { data, error } = await supabase
    .from('staff')
    .select('id, school_id, staff_id, full_name, role, category, phone, email')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

const DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

/**
 * Duties assigned to this staff member. staff_duties.person_name is free
 * text, so duties are matched by name (case-insensitive) against the
 * staff record linked to the signed-in user. RLS enforces the same rule.
 */
export async function getMyDuties(staffRecord) {
  if (!staffRecord) return []
  const { data, error } = await supabase
    .from('staff_duties')
    .select('id, duty_type, day, start_time, end_time, shift, location, status, notes')
    .eq('school_id', staffRecord.school_id)
    .eq('category', 'Non-Teaching')
    .ilike('person_name', staffRecord.full_name.trim())
  if (error) throw new Error(error.message)
  const duties = data || []
  return duties.sort((a, b) => {
    const dayA = DAY_ORDER.indexOf(String(a.day || '').toLowerCase())
    const dayB = DAY_ORDER.indexOf(String(b.day || '').toLowerCase())
    if (dayA !== dayB) return (dayA === -1 ? 99 : dayA) - (dayB === -1 ? 99 : dayB)
    return String(a.start_time || '').localeCompare(String(b.start_time || ''))
  })
}

export function formatDutyTime(duty) {
  if (!duty.start_time && !duty.end_time) return ''
  const start = duty.start_time ? String(duty.start_time).slice(0, 5) : ''
  const end = duty.end_time ? String(duty.end_time).slice(0, 5) : ''
  if (start && end) return `${start} – ${end}`
  return start || end
}
