// NonTeachingPortal.jsx — Non-Teaching Staff Portal (Phase 2).
// Shows the staff member's area of work (duties from staff_duties,
// category Non-Teaching) and school announcements only.
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiBriefcase } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import AnnouncementsFeed from '../components/AnnouncementsFeed'
import NotificationPrompt from '../components/NotificationPrompt'
import { formatDutyTime, getMyDuties, getMyStaffRecord } from '../services/nonTeachingService'
import './Auth.css'

const STATUS_CLASS = {
  Assigned: 'ann-status-scheduled',
  Done: 'ann-status-published',
}

export default function NonTeachingPortal() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [record, setRecord] = useState(null)
  const [duties, setDuties] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const staffRecord = await getMyStaffRecord()
        const myDuties = staffRecord ? await getMyDuties(staffRecord) : []
        if (!active) return
        setRecord(staffRecord)
        setDuties(myDuties)
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load your portal.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  async function signOut() {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="auth-page">
      <main className="auth-card" style={{ maxWidth: 900 }}>
        <h1>Staff Portal</h1>
        <p className="sub">
          Welcome, {record?.full_name || user?.name || 'Staff Member'}
          {record?.role ? ` · ${record.role}` : ''}. Your area of work and school announcements
          appear here.
        </p>
        <p className="auth-row">
          <button type="button" className="auth-link" onClick={signOut}>
            Sign out
          </button>
        </p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p role="status">Loading your portal...</p>
        ) : (
          <>
            <section className="ann-feed" aria-label="Area of work">
              <header className="ann-feed-header">
                <h2>
                  <FiBriefcase /> My area of work
                </h2>
              </header>
              {duties.length === 0 ? (
                <p className="ann-empty">
                  No duties are assigned to you yet. Your school admin assigns duties in the
                  timetable module.
                </p>
              ) : (
                <ul className="ann-list">
                  {duties.map((duty) => (
                    <li key={duty.id} className="ann-card">
                      <div className="ann-card-main" style={{ cursor: 'default' }}>
                        <span className="ann-card-top">
                          <span className="ann-chip ann-chip-academic">{duty.duty_type}</span>
                          <span
                            className={`ann-status ${STATUS_CLASS[duty.status] || 'ann-status-draft'}`}
                          >
                            {duty.status || 'Assigned'}
                          </span>
                        </span>
                        <strong className="ann-title">
                          {duty.day || 'Day not set'}
                          {formatDutyTime(duty) ? ` · ${formatDutyTime(duty)}` : ''}
                        </strong>
                        {duty.location && (
                          <span className="ann-preview">Location: {duty.location}</span>
                        )}
                        {duty.notes && <span className="ann-date">{duty.notes}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <NotificationPrompt />
            <AnnouncementsFeed title="School announcements" />
          </>
        )}
      </main>
    </div>
  )
}
