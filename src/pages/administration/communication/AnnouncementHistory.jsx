// AnnouncementHistory.jsx — admin list of announcements with status,
// delivery stats, publish/schedule controls, and the WhatsApp extra channel.
import React from 'react'
import {
  duplicateAnnouncement,
  deleteAnnouncement,
  publishAnnouncement,
  requestAnnouncementPush,
  unscheduleAnnouncement,
  archiveAnnouncement,
  AUDIENCES,
} from '../../../services/communicationService'
import { useConfirm } from '../../../context/ConfirmContext'
import { useToast } from '../../../context/ToastContext'
import RecipientManagement from './RecipientManagement'

const STATUS_CLASS = {
  Draft: 'ann-status-draft',
  Scheduled: 'ann-status-scheduled',
  Published: 'ann-status-published',
  Archived: 'ann-status-archived',
  'Opened in WhatsApp': 'ann-status-whatsapp',
}

const audienceLabel = (keys = []) =>
  keys.map((key) => AUDIENCES.find((a) => a.key === key)?.label || key).join(', ')

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : ''

export default function AnnouncementHistory({ announcements = [], school, onRefresh }) {
  const { confirm } = useConfirm()
  const toast = useToast()

  const onDuplicate = async (a) => {
    const ok = await confirm({
      title: 'Duplicate announcement?',
      message: `Duplicate "${a.title}" as a new draft?`,
      confirmLabel: 'Duplicate',
    })
    if (!ok) return
    await duplicateAnnouncement(a)
    onRefresh()
  }

  const onDelete = async (a) => {
    const ok = await confirm({
      title: 'Delete announcement?',
      message: `Delete "${a.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    await deleteAnnouncement(a.id)
    onRefresh()
  }

  const run = async (action, successMessage) => {
    try {
      await action()
      toast.success(successMessage)
      onRefresh()
    } catch (error) {
      toast.error(error.message || 'Action failed.')
    }
  }

  return (
    <div>
      <h4>History</h4>
      {announcements.length === 0 && <p className="ann-hint">No announcements yet.</p>}
      {announcements.map((a) => {
        const recipients = a.announcement_recipients || []
        const seen = recipients.filter((r) => r.seen_at).length
        const attachmentCount = a.announcement_attachments?.[0]?.count || 0
        return (
          <div key={a.id} className="ann-history-card">
            <div className="ann-history-top">
              <strong>{a.title}</strong>
              <span className={`ann-status ${STATUS_CLASS[a.status] || 'ann-status-draft'}`}>
                {a.status}
              </span>
              <span className="ann-stats">
                {a.category} • {audienceLabel(a.audiences)}
                {attachmentCount > 0 && ` • 📎 ${attachmentCount}`}
              </span>
            </div>

            {a.status === 'Scheduled' && a.scheduled_for && (
              <p className="ann-stats">🕒 Scheduled for {formatDate(a.scheduled_for)}</p>
            )}
            {a.status === 'Published' && a.published_at && (
              <p className="ann-stats">Published {formatDate(a.published_at)}</p>
            )}

            <p style={{ whiteSpace: 'pre-wrap' }}>{a.message}</p>

            {recipients.length > 0 && (
              <p className="ann-stats">
                Recipients: {recipients.length} · Seen in app: {seen}
              </p>
            )}

            <RecipientManagement announcement={a} school={school} onOpened={onRefresh} />

            <div className="ann-history-actions">
              {(a.status === 'Draft' || a.status === 'Scheduled') && (
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      await publishAnnouncement(a.id)
                      await requestAnnouncementPush(a.id)
                    }, 'Announcement published.')
                  }
                >
                  Publish now
                </button>
              )}
              {a.status === 'Scheduled' && (
                <button
                  type="button"
                  onClick={() =>
                    run(() => unscheduleAnnouncement(a.id), 'Schedule cancelled — back to draft.')
                  }
                >
                  Cancel schedule
                </button>
              )}
              {a.status === 'Published' && (
                <button
                  type="button"
                  onClick={() => run(() => archiveAnnouncement(a.id), 'Announcement archived.')}
                >
                  Archive
                </button>
              )}
              <button type="button" onClick={() => onDuplicate(a)}>
                Duplicate
              </button>
              <button type="button" className="danger" onClick={() => onDelete(a)}>
                Delete
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
