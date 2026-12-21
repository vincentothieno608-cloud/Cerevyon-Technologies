// announcementsFeedService.js — recipient side (parents & staff) of the
// in-app communication system. Row Level Security decides what a user can
// see: parents only rows addressed to their parent account, staff only rows
// addressed to their staff record, and only announcements that are live
// (Published, or Scheduled with a time that has passed).
import { supabase } from './supabaseClient'

const BUCKET = 'announcement-files'

export async function getMyAnnouncements(limit = 100) {
  const { data, error } = await supabase
    .from('announcement_recipients')
    .select(
      'id, seen_at, audience, announcements!inner(id, school_id, title, message, category, audiences, status, scheduled_for, published_at, created_at)',
    )
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)

  return (data || [])
    .filter((row) => row.announcements)
    .map((row) => ({
      recipientId: row.id,
      seenAt: row.seen_at,
      audience: row.audience,
      ...row.announcements,
    }))
}

export async function markAnnouncementSeen(recipientId) {
  const { error } = await supabase
    .from('announcement_recipients')
    .update({ seen_at: new Date().toISOString() })
    .eq('id', recipientId)
    .is('seen_at', null)
  if (error) throw new Error(error.message)
}

/**
 * Attachments for an announcement. RLS returns generic files plus files for
 * the user's own linked students only. Returns signed URLs for viewing.
 */
export async function getAnnouncementAttachments(announcementId) {
  const { data, error } = await supabase
    .from('announcement_attachments')
    .select('id, student_id, file_name, file_size, mime_type, file_path, created_at')
    .eq('announcement_id', announcementId)
    .order('created_at')
  if (error) throw new Error(error.message)
  if (!data?.length) return []

  const paths = data.map((row) => row.file_path)
  const { data: signed, error: signError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, 600)
  if (signError) throw new Error(signError.message)

  return data.map((row, index) => ({ ...row, url: signed?.[index]?.signedUrl || null }))
}

/**
 * Subscribe to announcement changes (RLS-filtered by Supabase Realtime).
 * Calls onChange (debounced by the caller) on any insert/update.
 * Returns an unsubscribe function.
 */
export function subscribeToAnnouncements(onChange) {
  const channel = supabase
    .channel('announcements-feed')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, onChange)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'announcement_recipients' },
      onChange,
    )
    .subscribe()
  return () => supabase.removeChannel(channel)
}

export function formatAnnouncementDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
