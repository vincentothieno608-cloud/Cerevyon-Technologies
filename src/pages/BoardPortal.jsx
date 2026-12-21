// BoardPortal.jsx — Board Portal (Phase 2 + Phase 4).
// Board members see: announcements, school performance (aggregate-only),
// student overview (whole-school statistics), and meeting documents.
// Individual student records are never exposed.
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiBarChart2, FiFileText, FiUsers } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import AnnouncementsFeed from '../components/AnnouncementsFeed'
import NotificationPrompt from '../components/NotificationPrompt'
import {
  getBoardPerformance,
  getBoardStatistics,
  getMyBoardDocuments,
  getMyBoardProfile,
} from '../services/boardService'
import { formatFileSize } from '../services/announcementsFeedService'
import './Auth.css'

const formatPercent = (value) => (value == null ? '—' : `${value}%`)

function PerformanceSection({ data }) {
  const terms = data?.terms || []
  const latest = terms.length ? terms[terms.length - 1] : null
  const latestTermLabel = data?.latest_term
    ? `${data.latest_term.term} · ${data.latest_term.academic_year}`
    : '—'

  return (
    <section className="ann-feed" aria-label="School performance">
      <header className="ann-feed-header">
        <h2>
          <FiBarChart2 /> School performance
        </h2>
      </header>
      {terms.length === 0 ? (
        <p className="ann-empty">No final results have been recorded yet.</p>
      ) : (
        <>
          <div className="board-cards">
            <div className="board-card">
              <strong>{latestTermLabel}</strong>
              <span>Latest term</span>
            </div>
            <div className="board-card">
              <strong>{latest?.learners ?? 0}</strong>
              <span>Learners assessed</span>
            </div>
            <div className="board-card">
              <strong>{latest?.avg_marks ?? '—'}</strong>
              <span>Average marks</span>
            </div>
            <div className="board-card">
              <strong>{formatPercent(latest?.pass_rate)}</strong>
              <span>Pass rate (Meets/Exceeds+)</span>
            </div>
          </div>

          <h3 className="board-subhead">Term-by-term trend</h3>
          <div className="board-scroll">
            <table className="board-table">
              <thead>
                <tr>
                  <th>Term</th>
                  <th>Learners</th>
                  <th>Average</th>
                  <th>Pass rate</th>
                </tr>
              </thead>
              <tbody>
                {terms.map((term, index) => (
                  <tr key={`${term.academic_year}-${term.term}-${index}`}>
                    <td>{term.term}</td>
                    <td>{term.learners}</td>
                    <td>{term.avg_marks ?? '—'}</td>
                    <td>{formatPercent(term.pass_rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(data.by_class || []).length > 0 && (
            <>
              <h3 className="board-subhead">Latest term — by class</h3>
              <div className="board-scroll">
                <table className="board-table">
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th>Class</th>
                      <th>Learners</th>
                      <th>Average</th>
                      <th>Pass rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.by_class.map((row, index) => (
                      <tr key={`${row.class_label}-${index}`}>
                        <td>{row.grade}</td>
                        <td>{row.class_label}</td>
                        <td>{row.learners}</td>
                        <td>{row.avg_marks ?? '—'}</td>
                        <td>{formatPercent(row.pass_rate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {(data.by_subject || []).length > 0 && (
            <>
              <h3 className="board-subhead">Latest term — by subject</h3>
              <div className="board-scroll">
                <table className="board-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Entries</th>
                      <th>Average</th>
                      <th>Pass rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.by_subject.map((row, index) => (
                      <tr key={`${row.subject}-${index}`}>
                        <td>{row.subject}</td>
                        <td>{row.entries}</td>
                        <td>{row.avg_marks ?? '—'}</td>
                        <td>{formatPercent(row.pass_rate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <p className="ann-hint">
            Aggregate figures only — individual student records are never shown to the board.
          </p>
        </>
      )}
    </section>
  )
}

function StatisticsSection({ data }) {
  if (!data) return null
  const students = data.students || {}
  const staff = data.staff || {}

  return (
    <section className="ann-feed" aria-label="Student overview">
      <header className="ann-feed-header">
        <h2>
          <FiUsers /> Student overview
        </h2>
      </header>
      <div className="board-cards">
        <div className="board-card">
          <strong>{students.total ?? 0}</strong>
          <span>Students</span>
        </div>
        <div className="board-card">
          <strong>{data.classes ?? 0}</strong>
          <span>Classes</span>
        </div>
        <div className="board-card">
          <strong>{data.streams ?? 0}</strong>
          <span>Streams</span>
        </div>
        <div className="board-card">
          <strong>{staff.total ?? 0}</strong>
          <span>
            Staff ({staff.teaching ?? 0} teaching · {staff.non_teaching ?? 0} non-teaching)
          </span>
        </div>
        <div className="board-card">
          <strong>{data.parents ?? 0}</strong>
          <span>Parents</span>
        </div>
      </div>

      {(students.by_grade || []).length > 0 && (
        <>
          <h3 className="board-subhead">Students by grade</h3>
          <div className="board-scroll">
            <table className="board-table">
              <thead>
                <tr>
                  <th>Grade</th>
                  <th>Students</th>
                </tr>
              </thead>
              <tbody>
                {students.by_grade.map((row, index) => (
                  <tr key={`${row.grade}-${index}`}>
                    <td>{row.grade}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {(students.by_pathway || []).length > 0 && (
        <>
          <h3 className="board-subhead">Students by pathway</h3>
          <div className="board-scroll">
            <table className="board-table">
              <thead>
                <tr>
                  <th>Pathway</th>
                  <th>Students</th>
                </tr>
              </thead>
              <tbody>
                {students.by_pathway.map((row, index) => (
                  <tr key={`${row.pathway}-${index}`}>
                    <td>{row.pathway}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="ann-hint">Whole-school statistics only — no individual student profiles.</p>
    </section>
  )
}

export default function BoardPortal() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [documents, setDocuments] = useState([])
  const [performance, setPerformance] = useState(null)
  const [statistics, setStatistics] = useState(null)
  const [reportsError, setReportsError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [boardProfile, docs] = await Promise.all([getMyBoardProfile(), getMyBoardDocuments()])
        if (!active) return
        setProfile(boardProfile)
        setDocuments(docs)
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load the board portal.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  // Phase 4 reports load separately and fail soft: the portal keeps working
  // even if the reports are unavailable.
  useEffect(() => {
    const schoolId = profile?.school_id
    if (!schoolId) return undefined
    let active = true
    async function loadReports() {
      try {
        const [perf, stats] = await Promise.all([
          getBoardPerformance(schoolId),
          getBoardStatistics(schoolId),
        ])
        if (!active) return
        setPerformance(perf)
        setStatistics(stats)
      } catch {
        if (active) setReportsError('Performance reports are not available yet.')
      }
    }
    loadReports()
    return () => {
      active = false
    }
  }, [profile?.school_id])

  async function signOut() {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="auth-page">
      <main className="auth-card" style={{ maxWidth: 900 }}>
        <h1>Board Portal</h1>
        <p className="sub">
          Welcome, {profile?.full_name || user?.name || 'Board Member'}. Announcements, school
          reports and meeting documents from your school appear here.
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
        {reportsError && !performance && (
          <p className="ann-empty" role="status">
            {reportsError}
          </p>
        )}

        {loading ? (
          <p role="status">Loading board portal...</p>
        ) : (
          <>
            <NotificationPrompt />
            <AnnouncementsFeed title="School announcements" />
            {performance && <PerformanceSection data={performance} />}
            {statistics && <StatisticsSection data={statistics} />}

            <section className="ann-feed" aria-label="Meeting documents">
              <header className="ann-feed-header">
                <h2>
                  <FiFileText /> Meeting minutes &amp; documents
                </h2>
              </header>
              {documents.length === 0 ? (
                <p className="ann-empty">No documents have been shared yet.</p>
              ) : (
                <ul className="ann-list">
                  {documents.map((doc) => (
                    <li key={doc.id} className="ann-card">
                      <div className="ann-card-main" style={{ cursor: 'default' }}>
                        <span className="ann-card-top">
                          <span className="ann-chip ann-chip-meeting">Document</span>
                        </span>
                        <strong className="ann-title">{doc.title}</strong>
                        {doc.description && <span className="ann-preview">{doc.description}</span>}
                        <span className="ann-date">
                          {new Date(doc.created_at).toLocaleDateString(undefined, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                          {doc.file_size ? ` · ${formatFileSize(doc.file_size)}` : ''}
                        </span>
                        {doc.url && (
                          <a
                            className="ann-file"
                            href={doc.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{ marginTop: 8 }}
                          >
                            {doc.file_name}
                            <small>Open document</small>
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
