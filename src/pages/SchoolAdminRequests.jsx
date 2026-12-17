import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSchoolApprovalRequests, reviewSchoolRequest } from '../services/registrationService'
import './Auth.css'

export default function SchoolAdminRequests() {
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyRequest, setBusyRequest] = useState('')

  async function loadRequests() {
    setError('')
    setLoading(true)
    try {
      setRequests(await getSchoolApprovalRequests())
    } catch (loadError) {
      setError(loadError.message || 'Unable to load school requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  async function decide(request, approve) {
    setError('')
    setBusyRequest(request.request_id)
    try {
      await reviewSchoolRequest(request.request_id, request.request_type, approve)
      setRequests((current) => current.filter((item) => item.request_id !== request.request_id))
    } catch (reviewError) {
      setError(reviewError.message || 'Unable to review this request.')
    } finally {
      setBusyRequest('')
    }
  }

  return (
    <div className="auth-page">
      <main className="auth-card" style={{ maxWidth: 760 }}>
        <h1>School verification requests</h1>
        <p className="sub">
          Approve teacher membership and verify parent relationships before granting access.
        </p>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        {loading ? (
          <p role="status">Loading requests...</p>
        ) : requests.length === 0 ? (
          <div className="auth-success">There are no requests awaiting review.</div>
        ) : (
          requests.map((request) => (
            <article
              key={`${request.request_type}-${request.request_id}`}
              className="auth-success"
              style={{ marginBottom: 12 }}
            >
              <h2>
                {request.request_type === 'teacher' ? 'Teacher membership' : 'Parent-student link'}
              </h2>
              <p>
                <strong>{request.requester_name}</strong> · {request.requester_email} ·{' '}
                {request.requester_phone || 'No phone recorded'}
              </p>
              <p>School: {request.school_name}</p>
              {request.request_type === 'parent' && (
                <p>
                  Student match: <strong>{request.student_name}</strong> · Admission{' '}
                  {request.admission_number}
                </p>
              )}
              {request.request_type === 'parent' && (
                <p>Confirm the family relationship with the school before approving access.</p>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button
                  className="auth-btn"
                  type="button"
                  onClick={() => decide(request, true)}
                  disabled={busyRequest === request.request_id}
                >
                  {busyRequest === request.request_id
                    ? 'Saving...'
                    : request.request_type === 'parent'
                      ? 'Verify and approve'
                      : 'Approve'}
                </button>
                <button
                  className="auth-btn"
                  type="button"
                  onClick={() => decide(request, false)}
                  disabled={busyRequest === request.request_id}
                  style={{ background: 'var(--gray-500)' }}
                >
                  Decline
                </button>
              </div>
            </article>
          ))
        )}
        <p className="auth-footer">
          <Link className="auth-link" to="/dashboard">
            Back to dashboard
          </Link>
        </p>
      </main>
    </div>
  )
}
