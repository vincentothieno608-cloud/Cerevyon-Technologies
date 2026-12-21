// scheduledAnnouncements.js — publishes due scheduled announcements and
// sends their FCM push. Runs every minute while the backend is running.
// The status flip doubles as a claim: rows are only selected while
// status = 'Scheduled', so an announcement is never published/pushed twice.
const { supabase } = require('../config/supabase')
const { pushAnnouncement } = require('../services/announcementPush.service')

const CHECK_INTERVAL_MS = 60 * 1000

// The job retries every minute; log schema problems ONCE with a clear,
// actionable message instead of spamming the console.
let schemaProblemLogged = false

function reportClaimError(error) {
  const message = String(error?.message || '')
  const missingColumn =
    message.includes('schema cache') || /column .* does not exist|Could not find/i.test(message)
  if (missingColumn) {
    if (!schemaProblemLogged) {
      schemaProblemLogged = true
      console.error(
        '[scheduled-announcements] Database schema is not ready — apply migrations ' +
          '027, 028 and 029 in the Supabase SQL editor ' +
          '(backend/src/database/migrations/). The job will start working ' +
          'automatically once they are applied.',
      )
    }
    return
  }
  console.error('[scheduled-announcements] claim failed:', message)
}

async function publishDueAnnouncements() {
  const now = new Date().toISOString()
  const { data: due, error } = await supabase
    .from('announcements')
    .update({ status: 'Published', published_at: now })
    .eq('status', 'Scheduled')
    .not('scheduled_for', 'is', null)
    .lte('scheduled_for', now)
    .select('id')
  if (error) {
    reportClaimError(error)
    return
  }
  if (!due?.length) return

  for (const row of due) {
    try {
      const result = await pushAnnouncement(row.id)
      console.log(`[scheduled-announcements] published ${row.id} — push:`, result)
    } catch (err) {
      console.error(`[scheduled-announcements] push failed for ${row.id}:`, err.message)
    }
  }
}

function startScheduledAnnouncementJob() {
  // Catch up immediately on startup (missed schedules while the backend
  // was down), then check every minute.
  publishDueAnnouncements().catch((err) => console.error('[scheduled-announcements]', err.message))
  const timer = setInterval(() => {
    publishDueAnnouncements().catch((err) =>
      console.error('[scheduled-announcements]', err.message),
    )
  }, CHECK_INTERVAL_MS)
  if (typeof timer.unref === 'function') timer.unref()
  return timer
}

module.exports = { startScheduledAnnouncementJob, publishDueAnnouncements }
