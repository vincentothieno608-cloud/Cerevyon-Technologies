// communicationService.js — admin side of the in-app communication system.
// Phase 1 of COMMUNICATION_PLAN.md: multi-audience announcements, scheduling,
// attachments (generic + personalized), read-receipt stats. WhatsApp helpers
// are kept as an optional extra channel.
import { supabase } from './supabaseClient'
import { authenticatedRequest } from '../api'

// ---------------------------------------------------------------------------
// WhatsApp helpers (kept — WhatsApp remains an optional channel)
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
export const AUDIENCES = [
  { key: 'parents', label: 'Parents' },
  { key: 'teachers', label: 'Teachers' },
  { key: 'non_teaching', label: 'Non-teaching staff' },
  { key: 'board', label: 'Board members' },
]

// Legacy fallback: staff roles that counted as non-teaching before the
// Phase 2 category field existed. The category field is authoritative now.
export const NON_TEACHING_STAFF_ROLES = ['Bursar', 'Librarian']

const ATTACHMENT_BUCKET = 'announcement-files'
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB, must match the storage bucket

// ---------------------------------------------------------------------------
// Admin: composition data
// ---------------------------------------------------------------------------
export async function getParentCoverage(schoolId) {
  const { data, error } = await supabase.rpc('parent_coverage', { p_school_id: schoolId })
  if (error) throw new Error(error.message)
  return data || { total: 0, with_app: 0 }
}

export async function getClassList() {
  const { data, error } = await supabase
    .from('classes')
    .select('id, name, grade')
    .order('grade')
    .order('name')
  if (error) throw new Error(error.message)
  return data || []
}

export async function getClassStudents(classId) {
  const { data, error } = await supabase
    .from('students')
    .select('id, adm_no, full_name')
    .eq('class_id', classId)
    .eq('status', 'active')
    .order('full_name')
  if (error) throw new Error(error.message)
  return data || []
}

export async function getAudienceDirectory() {
  const [parentsRes, staffRes, boardRes] = await Promise.all([
    supabase
      .from('parents')
      .select('id, full_name, phone, student_parents(students(id, adm_no, full_name, class_id))')
      .eq('status', 'active'),
    supabase.from('staff').select('id, full_name, phone, role, category').eq('status', 'active'),
    supabase.from('board_members').select('id, full_name, email, phone, status'),
  ])
  if (parentsRes.error) throw new Error(parentsRes.error.message)
  if (staffRes.error) throw new Error(staffRes.error.message)
  // Board members require migration 028; treat a missing table as empty.
  const board = boardRes.error ? [] : boardRes.data || []
  return {
    parents: parentsRes.data || [],
    staff: staffRes.data || [],
    boardMembers: board,
  }
}

/**
 * Resolve the recipient rows for an announcement from the loaded directory.
 * @returns {{ rows: Array, counts: { parents, teachers, nonTeaching, board } }}
 */
export function buildRecipients({ audiences, classIds = [], directory }) {
  const { parents, staff, boardMembers = [] } = directory
  const rows = []
  const counts = { parents: 0, teachers: 0, nonTeaching: 0, board: 0 }

  if (audiences.includes('parents')) {
    const selected = new Set(classIds)
    const list = parents.filter((parent) => {
      if (selected.size === 0) return true
      return (parent.student_parents || []).some((link) => selected.has(link.students?.class_id))
    })
    for (const parent of list) {
      rows.push({
        parent_id: parent.id,
        staff_id: null,
        phone: parent.phone,
        name: parent.full_name,
        audience: 'parents',
      })
    }
    counts.parents = list.length
  }

  if (audiences.includes('teachers')) {
    const list = staff.filter((s) => s.role === 'Teacher')
    for (const member of list) {
      rows.push({
        parent_id: null,
        staff_id: member.id,
        phone: member.phone,
        name: member.full_name,
        audience: 'teachers',
      })
    }
    counts.teachers = list.length
  }

  if (audiences.includes('non_teaching')) {
    const list = staff.filter(
      (s) => s.category === 'non-teaching' || NON_TEACHING_STAFF_ROLES.includes(s.role),
    )
    for (const member of list) {
      rows.push({
        parent_id: null,
        staff_id: member.id,
        phone: member.phone,
        name: member.full_name,
        audience: 'non_teaching',
      })
    }
    counts.nonTeaching = list.length
  }

  if (audiences.includes('board')) {
    const list = boardMembers.filter((member) => member.status === 'active')
    for (const member of list) {
      rows.push({
        parent_id: null,
        staff_id: null,
        board_member_id: member.id,
        phone: member.phone || member.email,
        name: member.full_name,
        audience: 'board',
      })
    }
    counts.board = list.length
  }

  return { rows, counts }
}

// ---------------------------------------------------------------------------
// Admin: announcement lifecycle
// ---------------------------------------------------------------------------
async function requireUserId() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) throw new Error('You must be signed in.')
  return user
}

async function requireSchool(userId) {
  const { data: school, error } = await supabase
    .from('schools')
    .select('id')
    .eq('owner_id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!school) throw new Error('No school is associated with this account.')
  return school
}

/**
 * Create the announcement row.
 * @param mode 'draft' | 'now' | 'schedule'
 */
export async function createAnnouncementRecord({
  title,
  message,
  category,
  audiences,
  classIds = [],
  mode = 'draft',
  scheduledFor = null,
}) {
  const user = await requireUserId()
  const school = await requireSchool(user.id)
  const payload = {
    school_id: school.id,
    created_by: user.id,
    title,
    message,
    category,
    audiences,
    class_ids: classIds,
    status: mode === 'now' ? 'Published' : mode === 'schedule' ? 'Scheduled' : 'Draft',
    published_at: mode === 'now' ? new Date().toISOString() : null,
    scheduled_for: mode === 'schedule' ? scheduledFor : null,
  }
  const { data, error } = await supabase.from('announcements').insert([payload]).select().single()
  if (error) throw new Error(error.message)
  return data
}

export async function addRecipients(announcement, rows) {
  if (!rows.length) return
  const payload = rows.map((r) => ({
    school_id: announcement.school_id,
    announcement_id: announcement.id,
    parent_id: r.parent_id || null,
    staff_id: r.staff_id || null,
    board_member_id: r.board_member_id || null,
    phone: r.phone,
    name: r.name,
    audience: r.audience || null,
    status: 'Draft',
  }))
  const { error } = await supabase.from('announcement_recipients').insert(payload)
  if (error) throw new Error(error.message)
}

export async function publishAnnouncement(id) {
  const { error } = await supabase
    .from('announcements')
    .update({ status: 'Published', published_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function scheduleAnnouncement(id, isoDate) {
  const { error } = await supabase
    .from('announcements')
    .update({ status: 'Scheduled', scheduled_for: isoDate })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function unscheduleAnnouncement(id) {
  const { error } = await supabase
    .from('announcements')
    .update({ status: 'Draft', scheduled_for: null })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function archiveAnnouncement(id) {
  const { error } = await supabase.from('announcements').update({ status: 'Archived' }).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select(
      '*, announcement_recipients(id, seen_at, name, phone, audience), announcement_attachments(count)',
    )
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}

export async function duplicateAnnouncement(a) {
  const { id, created_at, announcement_recipients, announcement_attachments, ...rest } = a
  const { error } = await supabase.from('announcements').insert([
    {
      ...rest,
      title: `${rest.title} (Copy)`,
      status: 'Draft',
      scheduled_for: null,
      published_at: null,
    },
  ])
  if (error) throw new Error(error.message)
}

export async function deleteAnnouncement(id) {
  // Best effort: remove stored files first, then the row (attachments cascade).
  const { data: attachments } = await supabase
    .from('announcement_attachments')
    .select('file_path')
    .eq('announcement_id', id)
  if (attachments?.length) {
    await supabase.storage.from(ATTACHMENT_BUCKET).remove(attachments.map((a) => a.file_path))
  }
  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw new Error(error.message)
  return true
}

export async function getAnnouncementStats(announcementId, recipients) {
  const total = recipients?.length || 0
  const seen = (recipients || []).filter((r) => r.seen_at).length
  return { total, seen }
}

// ---------------------------------------------------------------------------
// Attachments
// ---------------------------------------------------------------------------
const sanitizeFileName = (name) =>
  String(name || 'file')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .slice(-80)

export function validateAttachment(file) {
  if (file.size > MAX_FILE_SIZE) throw new Error(`"${file.name}" is larger than 10 MB.`)
  const ok = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (file.type && !ok.includes(file.type)) throw new Error(`"${file.name}" is not a PDF or image.`)
}

/**
 * Upload generic + personalized files for an announcement and record them.
 * @param genericFiles File[] — visible to every recipient
 * @param personalized [{ file: File, studentId: string }] — one student each
 */
export async function uploadAttachments(announcement, { genericFiles = [], personalized = [] }) {
  const user = await requireUserId()
  const rows = []
  const uploads = []

  for (const file of genericFiles) {
    validateAttachment(file)
    uploads.push({ file, studentId: null })
  }
  for (const item of personalized) {
    validateAttachment(item.file)
    uploads.push({ file: item.file, studentId: item.studentId })
  }

  for (const { file, studentId } of uploads) {
    const path = `${announcement.school_id}/${announcement.id}/${crypto.randomUUID()}_${sanitizeFileName(file.name)}`
    const { error } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .upload(path, file, { contentType: file.type || undefined, upsert: false })
    if (error) throw new Error(`Upload failed for "${file.name}": ${error.message}`)
    rows.push({
      school_id: announcement.school_id,
      announcement_id: announcement.id,
      student_id: studentId,
      file_path: path,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type || null,
      uploaded_by: user.id,
    })
  }

  if (rows.length) {
    const { error } = await supabase.from('announcement_attachments').insert(rows)
    if (error) throw new Error(error.message)
  }
  return rows.length
}

const normalizeAdm = (value) =>
  String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')

/**
 * Hybrid matching (Option C): try to match files to students by admission
 * number found in the file name. Returns { matched, unmatched }.
 * @param files File[]
 * @param students [{ id, adm_no, full_name }]
 */
export function matchFilesToStudents(files, students) {
  const byNormalized = new Map()
  const byStripped = new Map()
  for (const student of students) {
    const full = normalizeAdm(student.adm_no)
    if (full) byNormalized.set(full, student)
    const stripped = full.replace(/^ADM/, '')
    if (stripped) byStripped.set(stripped, student)
  }

  const matched = []
  const unmatched = []
  for (const file of files) {
    const base = file.name.replace(/\.[^.]+$/, '')
    const tokens = base
      .split(/[^A-Za-z0-9]+/)
      .filter(Boolean)
      .map((t) => normalizeAdm(t))
      .filter(Boolean)
    let student = null
    for (const token of tokens) {
      student = byNormalized.get(token) || byStripped.get(token) || null
      if (student) break
    }
    if (student) matched.push({ file, student })
    else unmatched.push({ file })
  }
  return { matched, unmatched }
}

// ---------------------------------------------------------------------------
// Push (Phase 3) — asks the backend to FCM-push a published announcement.
// Best effort: a push failure must never block publishing.
// ---------------------------------------------------------------------------
export async function requestAnnouncementPush(announcementId) {
  try {
    await authenticatedRequest(`/api/communication/announcements/${announcementId}/push`, {
      method: 'POST',
    })
    return true
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Legacy WhatsApp status (guarded so it never clobbers the in-app status)
// ---------------------------------------------------------------------------
export async function markOpenedInWhatsApp(id) {
  // Only legacy drafts flip to 'Opened in WhatsApp'. Published/scheduled
  // announcements keep their in-app status; the log records the WhatsApp send.
  const { data: announcement } = await supabase
    .from('announcements')
    .select('id, school_id')
    .eq('id', id)
    .maybeSingle()
  if (!announcement) return

  await supabase
    .from('announcements')
    .update({ status: 'Opened in WhatsApp' })
    .eq('id', id)
    .eq('status', 'Draft')

  await supabase.from('communication_logs').insert([
    {
      school_id: announcement.school_id,
      announcement_id: id,
      channel: 'WhatsApp',
      status: 'Opened in WhatsApp',
    },
  ])
}
