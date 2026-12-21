// announcementPush.service.js — sends FCM push for a published announcement.
// Resolves recipients (parents / staff / board members) to signed-in user
// accounts, looks up their registered device tokens, and sends one multicast
// message. Uses the service-role Supabase client (bypasses RLS) because the
// job runs without a user session.
const { supabase } = require('../config/supabase')
const { getFirebaseMessaging } = require('../config/firebase')

const MAX_BODY_LENGTH = 160
// FCM hard limit: 500 tokens per multicast call.
const FCM_BATCH_SIZE = 500
// Keep IN (...) clauses small and URL-safe for large schools.
const DB_BATCH_SIZE = 300

async function collectRecipientUserIds(announcementId) {
  const { data: recipients, error } = await supabase
    .from('announcement_recipients')
    .select('parent_id, staff_id, board_member_id')
    .eq('announcement_id', announcementId)
  if (error) throw new Error(error.message)
  if (!recipients?.length) return []

  const parentIds = [...new Set(recipients.map((r) => r.parent_id).filter(Boolean))]
  const staffIds = [...new Set(recipients.map((r) => r.staff_id).filter(Boolean))]
  const boardIds = [...new Set(recipients.map((r) => r.board_member_id).filter(Boolean))]

  const queries = []
  if (parentIds.length) {
    queries.push(
      supabase.from('parent_user_accounts').select('user_id').in('parent_id', parentIds),
    )
  }
  if (staffIds.length) {
    queries.push(
      supabase.from('staff').select('user_id').in('id', staffIds).not('user_id', 'is', null),
    )
  }
  if (boardIds.length) {
    queries.push(
      supabase
        .from('board_members')
        .select('user_id')
        .in('id', boardIds)
        .not('user_id', 'is', null),
    )
  }

  const results = await Promise.all(queries)
  const userIds = new Set()
  for (const result of results) {
    if (result.error) throw new Error(result.error.message)
    for (const row of result.data || []) {
      if (row.user_id) userIds.add(row.user_id)
    }
  }
  return [...userIds]
}

/**
 * Push a published (or just-scheduled-and-due) announcement to all registered
 * devices of its recipients. Returns { sent, failed, skipped }.
 */
async function pushAnnouncement(announcementId) {
  const messaging = getFirebaseMessaging()
  if (!messaging) return { sent: 0, failed: 0, skipped: 'firebase-not-configured' }

  const { data: announcement, error } = await supabase
    .from('announcements')
    .select('id, school_id, title, message, status')
    .eq('id', announcementId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!announcement) throw new Error('Announcement not found')
  if (announcement.status !== 'Published')
    return { sent: 0, failed: 0, skipped: `status-${announcement.status}` }

  const { data: school } = await supabase
    .from('schools')
    .select('name')
    .eq('id', announcement.school_id)
    .maybeSingle()

  const userIds = await collectRecipientUserIds(announcementId)
  if (!userIds.length) return { sent: 0, failed: 0, skipped: 'no-registered-users' }

  const tokens = await collectDeviceTokens(userIds)
  if (!tokens.length) return { sent: 0, failed: 0, skipped: 'no-registered-devices' }

  const body =
    announcement.message.length > MAX_BODY_LENGTH
      ? `${announcement.message.slice(0, MAX_BODY_LENGTH).trimEnd()}…`
      : announcement.message

  const baseMessage = {
    notification: {
      title: school?.name ? `${school.name}: ${announcement.title}` : announcement.title,
      body,
    },
    data: {
      type: 'announcement',
      announcementId: announcement.id,
      schoolId: announcement.school_id,
      link: `/dashboard?announcement=${announcement.id}`,
    },
    webpush: {
      notification: {
        tag: `announcement-${announcement.id}`,
      },
    },
  }

  // Send in batches of 500 (FCM hard limit per multicast call).
  let sent = 0
  let failed = 0
  const invalidTokens = []
  for (let i = 0; i < tokens.length; i += FCM_BATCH_SIZE) {
    const batch = tokens.slice(i, i + FCM_BATCH_SIZE)
    const response = await messaging.sendEachForMulticast({
      ...baseMessage,
      tokens: batch,
    })
    sent += response.successCount
    failed += response.failureCount
    response.responses.forEach((entry, index) => {
      if (!entry.success) {
        const code = entry.error?.code
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token'
        ) {
          invalidTokens.push(batch[index])
        }
      }
    })
  }

  // Remove tokens FCM says are no longer valid (batched for the same
  // URL-length reason as the lookups).
  for (let i = 0; i < invalidTokens.length; i += DB_BATCH_SIZE) {
    await supabase
      .from('device_tokens')
      .delete()
      .in('token', invalidTokens.slice(i, i + DB_BATCH_SIZE))
  }

  return { sent, failed, skipped: null }
}

async function collectDeviceTokens(userIds) {
  const tokens = []
  for (let i = 0; i < userIds.length; i += DB_BATCH_SIZE) {
    const batch = userIds.slice(i, i + DB_BATCH_SIZE)
    const { data, error } = await supabase
      .from('device_tokens')
      .select('token')
      .in('user_id', batch)
    if (error) throw new Error(error.message)
    for (const row of data || []) tokens.push(row.token)
  }
  return tokens
}

module.exports = { pushAnnouncement, collectRecipientUserIds }