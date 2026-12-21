// AnnouncementsFeed.jsx — in-app announcement feed for parents and staff.
// Shows live announcements with an unread badge; opening one marks it seen
// and reveals attachments (generic + the user's own children's files).
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FiAlertCircle, FiBell, FiRefreshCw } from 'react-icons/fi'
import {
  formatAnnouncementDate,
  formatFileSize,
  getAnnouncementAttachments,
  getMyAnnouncements,
  markAnnouncementSeen,
  subscribeToAnnouncements,
} from '../services/announcementsFeedService'
import { listenForPushMessages } from '../services/pushNotificationService'
import '../styles/announcements.css'

const CATEGORY_COLORS = {
  'General Notice': 'general',
  'School Events': 'events',
  'Academic Updates': 'academic',
  'Meeting Notices': 'meeting',
  'Emergency Notices': 'emergency',
  Other: 'other',
}

export default function AnnouncementsFeed({ title = 'Announcements' }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)
  const [attachments, setAttachments] = useState([])
  const [attachmentsLoading, setAttachmentsLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const reloadTimer = useRef(null)
  const itemsRef = useRef([])
  itemsRef.current = items

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await getMyAnnouncements()
      setItems(data)
      setError('')
    } catch (loadError) {
      if (!silent) setError(loadError.message || 'Unable to load announcements.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
    const unsubscribe = subscribeToAnnouncements(() => {
      // Debounce realtime bursts into a single reload.
      clearTimeout(reloadTimer.current)
      reloadTimer.current = setTimeout(() => load(true), 400)
    })
    return () => {
      clearTimeout(reloadTimer.current)
      unsubscribe()
    }
  }, [load])

  // Phase 3: a notification tap opened the app with ?announcement=<id>.
  useEffect(() => {
    if (!items.length) return
    const params = new URLSearchParams(window.location.search)
    const targetId = params.get('announcement')
    if (!targetId) return
    const item = items.find((row) => row.id === targetId)
    if (item && openId !== targetId) toggleOpen(item)
    params.delete('announcement')
    const query = params.toString()
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items])

  // Phase 3: the app was already open; the service worker forwards the tap.
  useEffect(() => {
    const onWindowMessage = (event) => {
      if (event.data?.type !== 'open-announcement') return
      const item = itemsRef.current.find((row) => row.id === event.data.announcementId)
      if (item) toggleOpen(item)
    }
    window.addEventListener('message', onWindowMessage)
    return () => window.removeEventListener('message', onWindowMessage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Phase 3: foreground FCM messages open the announcement in the feed.
  useEffect(
    () =>
      listenForPushMessages((announcementId) => {
        const item = itemsRef.current.find((row) => row.id === announcementId)
        if (item) toggleOpen(item)
      }),
    [],
  )

  const unreadCount = items.filter((item) => !item.seenAt).length

  async function toggleOpen(item) {
    if (openId === item.id) {
      setOpenId(null)
      setAttachments([])
      return
    }
    setOpenId(item.id)
    setAttachmentsLoading(true)
    setAttachments([])
    try {
      setAttachments(await getAnnouncementAttachments(item.id))
    } catch {
      setAttachments([])
    } finally {
      setAttachmentsLoading(false)
    }
    if (!item.seenAt) {
      setItems((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, seenAt: new Date().toISOString() } : row,
        ),
      )
      markAnnouncementSeen(item.recipientId).catch(() => {})
    }
  }

  return (
    <section className="ann-feed" aria-label={title}>
      <header className="ann-feed-header">
        <h2>
          <FiBell /> {title}
          {unreadCount > 0 && <span className="ann-unread-badge">{unreadCount} new</span>}
        </h2>
        <button
          type="button"
          className="ann-refresh"
          onClick={() => {
            setRefreshing(true)
            load(true)
          }}
          disabled={refreshing || loading}
          aria-label="Refresh announcements"
        >
          <FiRefreshCw />
        </button>
      </header>

      {error && (
        <p className="ann-error" role="alert">
          <FiAlertCircle /> {error}
        </p>
      )}

      {loading ? (
        <p className="ann-empty">Loading announcements...</p>
      ) : items.length === 0 ? (
        <p className="ann-empty">
          No announcements yet. They will appear here when your school sends them.
        </p>
      ) : (
        <ul className="ann-list">
          {items.map((item) => {
            const isOpen = openId === item.id
            const categoryClass = CATEGORY_COLORS[item.category] || 'other'
            return (
              <li key={item.id} className={`ann-card${item.seenAt ? '' : ' ann-unread'}`}>
                <button
                  type="button"
                  className="ann-card-main"
                  onClick={() => toggleOpen(item)}
                  aria-expanded={isOpen}
                >
                  <span className="ann-card-top">
                    <span className={`ann-chip ann-chip-${categoryClass}`}>{item.category}</span>
                    {!item.seenAt && <span className="ann-new-dot" aria-label="New" />}
                  </span>
                  <strong className="ann-title">{item.title}</strong>
                  {!isOpen && <span className="ann-preview">{item.message}</span>}
                  <span className="ann-date">
                    {formatAnnouncementDate(item.published_at || item.created_at)}
                  </span>
                </button>

                {isOpen && (
                  <div className="ann-read">
                    <p className="ann-message">{item.message}</p>

                    <div className="ann-attachments">
                      <h3>Attachments</h3>
                      {attachmentsLoading ? (
                        <p className="ann-empty">Loading attachments...</p>
                      ) : attachments.length === 0 ? (
                        <p className="ann-empty">No attachments.</p>
                      ) : (
                        <ul>
                          {attachments.map((file) => (
                            <li key={file.id}>
                              {file.url ? (
                                <a
                                  className="ann-file"
                                  href={file.url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {file.file_name}
                                  <small>
                                    {formatFileSize(file.file_size)}
                                    {file.mime_type === 'application/pdf' ? ' · PDF' : ''}
                                  </small>
                                </a>
                              ) : (
                                <span className="ann-file ann-file-disabled">
                                  {file.file_name}
                                  <small>unavailable</small>
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
