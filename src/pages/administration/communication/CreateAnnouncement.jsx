// CreateAnnouncement.jsx — admin composer for the in-app communication system.
// Multi-audience selection, class targeting, generic + personalized
// attachments (hybrid auto-match by admission number), publish now / schedule.
import React, { useEffect, useMemo, useState } from 'react'
import {
  AUDIENCES,
  addRecipients,
  buildRecipients,
  createAnnouncementRecord,
  getClassList,
  getClassStudents,
  getAudienceDirectory,
  getParentCoverage,
  matchFilesToStudents,
  requestAnnouncementPush,
  uploadAttachments,
} from '../../../services/communicationService'
import { useToast } from '../../../context/ToastContext'
import '../../../styles/announcements.css'

const CATS = [
  'General Notice',
  'School Events',
  'Academic Updates',
  'Meeting Notices',
  'Emergency Notices',
  'Other',
]

let fileKey = 0
const nextKey = () => `f${++fileKey}_${Date.now()}`

export default function CreateAnnouncement({ school, onCreated }) {
  const toast = useToast()
  const [form, setForm] = useState({
    title: '',
    message: '',
    category: 'General Notice',
  })
  const [audiences, setAudiences] = useState([])
  const [classIds, setClassIds] = useState([])
  const [classes, setClasses] = useState([])
  const [directory, setDirectory] = useState({ parents: [], staff: [] })
  const [coverage, setCoverage] = useState({ total: 0, with_app: 0 })

  const [genericFiles, setGenericFiles] = useState([])
  const [personalClassId, setPersonalClassId] = useState('')
  const [personalStudents, setPersonalStudents] = useState([])
  const [matched, setMatched] = useState([]) // { key, file, student }
  const [queue, setQueue] = useState([]) // { key, file, studentId }

  const [timing, setTiming] = useState('now')
  const [scheduledFor, setScheduledFor] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getClassList()
      .then(setClasses)
      .catch(() => {})
    getAudienceDirectory()
      .then(setDirectory)
      .catch(() => {})
    if (school?.id)
      getParentCoverage(school.id)
        .then(setCoverage)
        .catch(() => {})
  }, [school?.id])

  useEffect(() => {
    if (!personalClassId) {
      setPersonalStudents([])
      return
    }
    getClassStudents(personalClassId)
      .then(setPersonalStudents)
      .catch(() => setPersonalStudents([]))
  }, [personalClassId])

  const reach = useMemo(() => {
    if (!audiences.length) return null
    return buildRecipients({ audiences, classIds, directory })
  }, [audiences, classIds, directory])

  const toggleAudience = (key) => {
    setAudiences((current) =>
      current.includes(key) ? current.filter((a) => a !== key) : [...current, key],
    )
  }

  const toggleClass = (id) => {
    setClassIds((current) =>
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
    )
  }

  function addGenericFiles(event) {
    const files = Array.from(event.target.files || [])
    setGenericFiles((current) => [...current, ...files.map((file) => ({ key: nextKey(), file }))])
    event.target.value = ''
  }

  function addPersonalFiles(event) {
    const files = Array.from(event.target.files || [])
    if (!files.length) return
    if (!personalStudents.length) {
      toast.error('Choose a class first so files can be matched to students.')
      event.target.value = ''
      return
    }
    const { matched: autoMatched, unmatched } = matchFilesToStudents(files, personalStudents)
    const takenStudentIds = new Set([
      ...matched.map((m) => m.student.id),
      ...queue.map((q) => q.studentId).filter(Boolean),
    ])
    setMatched((current) => [
      ...current,
      ...autoMatched
        .filter((m) => !takenStudentIds.has(m.student.id))
        .map((m) => ({ key: nextKey(), file: m.file, student: m.student })),
    ])
    setQueue((current) => [
      ...current,
      ...unmatched.map((u) => ({ key: nextKey(), file: u.file, studentId: '' })),
    ])
    const duplicates =
      autoMatched.length - autoMatched.filter((m) => !takenStudentIds.has(m.student.id)).length
    if (duplicates > 0)
      toast.info(`${duplicates} file(s) skipped — a file for that student is already attached.`)
    event.target.value = ''
  }

  function assignQueueItem(key, studentId) {
    const item = queue.find((q) => q.key === key)
    if (!item || !studentId) return
    const student = personalStudents.find((s) => s.id === studentId)
    if (!student) return
    setQueue((current) => current.filter((q) => q.key !== key))
    setMatched((current) => [...current, { key, file: item.file, student }])
  }

  function resetForm() {
    setForm({ title: '', message: '', category: 'General Notice' })
    setAudiences([])
    setClassIds([])
    setGenericFiles([])
    setPersonalClassId('')
    setMatched([])
    setQueue([])
    setTiming('now')
    setScheduledFor('')
  }

  async function submit(mode) {
    if (busy) return
    if (!form.title.trim() || !form.message.trim())
      return toast.error('Title and message are required.')
    if (!audiences.length) return toast.error('Choose at least one audience.')
    if (queue.length) return toast.error('Assign every queued file to a student before sending.')
    if (mode === 'schedule') {
      if (!scheduledFor) return toast.error('Choose the schedule date and time.')
      if (new Date(scheduledFor).getTime() <= Date.now())
        return toast.error('Scheduled time must be in the future.')
    }

    const { rows } = buildRecipients({ audiences, classIds, directory })
    if (!rows.length)
      return toast.error(
        'This audience has no recipients yet. Register board members under Administration → Board, or add parents/staff first.',
      )

    setBusy(true)
    try {
      const scheduledIso = mode === 'schedule' ? new Date(scheduledFor).toISOString() : null
      const announcement = await createAnnouncementRecord({
        title: form.title.trim(),
        message: form.message.trim(),
        category: form.category,
        audiences,
        classIds,
        mode,
        scheduledFor: scheduledIso,
      })
      await addRecipients(announcement, rows)
      const attachmentCount = await uploadAttachments(announcement, {
        genericFiles: genericFiles.map((g) => g.file),
        personalized: matched.map((m) => ({ file: m.file, studentId: m.student.id })),
      })
      // Phase 3: push to registered devices (best effort — never blocks).
      if (mode === 'now') await requestAnnouncementPush(announcement.id)
      toast.success(
        mode === 'now'
          ? `Published — reaching ${rows.length} recipient${rows.length === 1 ? '' : 's'}${attachmentCount ? ` with ${attachmentCount} attachment${attachmentCount === 1 ? '' : 's'}` : ''}.`
          : mode === 'schedule'
            ? `Scheduled for ${new Date(scheduledFor).toLocaleString()}.`
            : 'Saved as draft.',
      )
      resetForm()
      onCreated?.()
    } catch (error) {
      toast.error(error.message || 'Unable to save the announcement.')
    } finally {
      setBusy(false)
    }
  }

  const parentsWithoutApp = Math.max(0, coverage.total - coverage.with_app)

  return (
    <div className="ann-composer">
      <h4>New announcement</h4>

      <div className="ann-field">
        <label htmlFor="ann-title">Title</label>
        <input
          id="ann-title"
          type="text"
          required
          placeholder="Announcement title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </div>

      <div className="ann-field">
        <label htmlFor="ann-message">Message</label>
        <textarea
          id="ann-message"
          required
          rows={4}
          placeholder="Write your announcement..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
      </div>

      <div className="ann-field">
        <label htmlFor="ann-category">Category</label>
        <select
          id="ann-category"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          {CATS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="ann-field">
        <span className="ann-group-label">Send to</span>
        <div className="ann-check-grid">
          {AUDIENCES.map((audience) => (
            <label
              key={audience.key}
              className={`ann-check${audiences.includes(audience.key) ? ' checked' : ''}`}
            >
              <input
                type="checkbox"
                checked={audiences.includes(audience.key)}
                onChange={() => toggleAudience(audience.key)}
              />
              {audience.label}
            </label>
          ))}
        </div>
      </div>

      {audiences.includes('parents') && (
        <div className="ann-field">
          <span className="ann-group-label">
            Narrow to classes (leave all unchecked for every class)
          </span>
          <div className="ann-classes">
            {classes.map((cls) => (
              <label
                key={cls.id}
                className={`ann-check${classIds.includes(cls.id) ? ' checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={classIds.includes(cls.id)}
                  onChange={() => toggleClass(cls.id)}
                />
                {cls.name} · Grade {cls.grade}
              </label>
            ))}
            {classes.length === 0 && <p className="ann-hint">No classes registered yet.</p>}
          </div>
        </div>
      )}

      {reach && (
        <div className={`ann-reach${parentsWithoutApp > 0 ? ' warn' : ''}`}>
          <strong>Reaching:</strong>{' '}
          {reach.counts.parents > 0 && (
            <>
              {reach.counts.parents} parent{reach.counts.parents === 1 ? '' : 's'}
              {coverage.total > 0 &&
                ` (${coverage.with_app} with the app · ${parentsWithoutApp} WhatsApp only)`}
              {'; '}
            </>
          )}
          {reach.counts.teachers > 0 && (
            <>
              {reach.counts.teachers} teacher{reach.counts.teachers === 1 ? '' : 's'}
              {'; '}
            </>
          )}
          {reach.counts.nonTeaching > 0 && (
            <>
              {reach.counts.nonTeaching} non-teaching staff
              {'; '}
            </>
          )}
          {reach.counts.board > 0 && (
            <>
              {reach.counts.board} board member{reach.counts.board === 1 ? '' : 's'}
              {'; '}
            </>
          )}
          {reach.rows.length === 0 && 'nobody yet — register recipients first'}
        </div>
      )}

      <div className="ann-field">
        <span className="ann-group-label">Generic attachments (everyone sees these)</span>
        <input type="file" multiple accept=".pdf,image/*" onChange={addGenericFiles} />
        {genericFiles.length > 0 && (
          <ul className="ann-files-list">
            {genericFiles.map((item) => (
              <li key={item.key}>
                <span>{item.file.name}</span>
                <button
                  type="button"
                  className="ann-remove"
                  onClick={() =>
                    setGenericFiles((current) => current.filter((g) => g.key !== item.key))
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="ann-field">
        <span className="ann-group-label">
          Personalized attachments (report cards — each family sees only their own)
        </span>
        <select
          value={personalClassId}
          onChange={(e) => {
            setPersonalClassId(e.target.value)
            setMatched([])
            setQueue([])
          }}
        >
          <option value="">Choose a class...</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name} · Grade {cls.grade}
            </option>
          ))}
        </select>

        {personalClassId && (
          <>
            <input
              type="file"
              multiple
              accept=".pdf,image/*"
              onChange={addPersonalFiles}
              aria-label="Upload report card files"
            />
            <p className="ann-hint">
              Files named with the admission number (e.g. ADM0123_report.pdf) match automatically.
              Anything else lands in the assignment queue below.
            </p>

            {matched.length > 0 && (
              <>
                <span className="ann-group-label">Matched ({matched.length})</span>
                <ul className="ann-files-list ann-matched">
                  {matched.map((item) => (
                    <li key={item.key}>
                      <span>
                        ✅ {item.file.name} → {item.student.full_name} ({item.student.adm_no})
                      </span>
                      <button
                        type="button"
                        className="ann-remove"
                        onClick={() =>
                          setMatched((current) => current.filter((m) => m.key !== item.key))
                        }
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {queue.length > 0 && (
              <>
                <span className="ann-group-label">
                  Needs assignment ({queue.length}) — nothing sends until these are assigned
                </span>
                <ul className="ann-files-list ann-queue">
                  {queue.map((item) => (
                    <li key={item.key}>
                      <span>❓ {item.file.name}</span>
                      <select
                        value={item.studentId}
                        onChange={(e) => assignQueueItem(item.key, e.target.value)}
                        aria-label={`Assign ${item.file.name} to a student`}
                      >
                        <option value="">Choose student...</option>
                        {personalStudents
                          .filter(
                            (s) =>
                              !matched.some((m) => m.student.id === s.id) &&
                              s.id !== item.studentId,
                          )
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.full_name} ({s.adm_no})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        className="ann-remove"
                        onClick={() =>
                          setQueue((current) => current.filter((q) => q.key !== item.key))
                        }
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>

      <div className="ann-field">
        <span className="ann-group-label">Timing</span>
        <div className="ann-timing">
          <label>
            <input
              type="radio"
              name="ann-timing"
              checked={timing === 'now'}
              onChange={() => setTiming('now')}
            />
            Publish now
          </label>
          <label>
            <input
              type="radio"
              name="ann-timing"
              checked={timing === 'schedule'}
              onChange={() => setTiming('schedule')}
            />
            Schedule
          </label>
          {timing === 'schedule' && (
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              aria-label="Schedule date and time"
            />
          )}
        </div>
      </div>

      <div className="ann-actions">
        <button
          type="button"
          className="btn-primary"
          disabled={busy}
          onClick={() => submit(timing === 'schedule' ? 'schedule' : 'now')}
        >
          {busy
            ? 'Working...'
            : timing === 'schedule'
              ? 'Schedule announcement'
              : 'Publish announcement'}
        </button>
        <button type="button" disabled={busy} onClick={() => submit('draft')}>
          Save as draft
        </button>
      </div>
    </div>
  )
}
