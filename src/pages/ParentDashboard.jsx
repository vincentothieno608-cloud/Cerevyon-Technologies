import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getMySchoolRegistration } from '../services/registrationService'
import { getLinkedStudents, getPublishedResults } from '../services/parentPortalService'
import AnnouncementsFeed from '../components/AnnouncementsFeed'
import NotificationPrompt from '../components/NotificationPrompt'
import './Auth.css'

export default function ParentDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [children, setChildren] = useState([])
  const [schoolNames, setSchoolNames] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [students, registrations] = await Promise.all([
          getLinkedStudents(),
          getMySchoolRegistration(),
        ])
        const schoolMap = Object.fromEntries(
          registrations.map((item) => [item.school_id, item.school_name]),
        )
        const studentsWithResults = await Promise.all(
          students.map(async (student) => ({
            ...student,
            results: await getPublishedResults(student),
          })),
        )
        if (active) {
          setSchoolNames(schoolMap)
          setChildren(studentsWithResults)
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load your parent dashboard.')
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
        <h1>Family Learning Portal</h1>
        <p className="sub">
          Welcome, {user?.name}. This shared Parent / Student account only shows learners verified
          by their school.
        </p>
        <p className="auth-row">
          <Link className="auth-link" to="/registration">
            Connect another student
          </Link>
          <Link className="auth-link" to="/academics/ai-learning">
            Open AI Learning
          </Link>
          <button type="button" className="auth-link" onClick={signOut}>
            Sign out
          </button>
        </p>

        <NotificationPrompt />
        <AnnouncementsFeed title="School announcements" />

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        {loading ? (
          <p role="status">Loading verified student records...</p>
        ) : children.length === 0 ? (
          <div className="auth-success">
            No verified student links yet. Submit a school link request and return after the School
            Admin approves it.
          </div>
        ) : (
          children.map((student) => (
            <section key={student.id} className="auth-success" style={{ marginBottom: 16 }}>
              <h2>{student.full_name}</h2>
              <p>
                {schoolNames[student.school_id] || 'School'} · Admission {student.adm_no} ·{' '}
                {student.classes?.name || 'Class not recorded'} · {student.pathway}
              </p>
              <h3 style={{ marginTop: 16 }}>Published results</h3>
              {student.results.length === 0 ? (
                <p>No published results are available yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Year / term</th>
                        <th>Class</th>
                        <th>Subject</th>
                        <th>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {student.results.map((result, index) => (
                        <tr
                          key={`${result.academic_year}-${result.term}-${result.subject}-${index}`}
                        >
                          <td>
                            {result.academic_year} · {result.term}
                          </td>
                          <td>{result.class_label}</td>
                          <td>{result.subject}</td>
                          <td>{result.marks ?? result.rubric ?? 'Not entered'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))
        )}
      </main>
    </div>
  )
}
