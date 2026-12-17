import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import * as authService from '../../../services/authService'
import {
  cancelAdministratorInvitation,
  getAdministratorTransferData,
  getMyAdministratorInvitations,
  inviteSchoolTeacher,
  respondToAdministratorInvitation,
} from '../../../services/administratorTransferService'
import './AdministratorSuccession.css'

function schoolName(invitation) {
  const school = invitation.schools
  return Array.isArray(school) ? school[0]?.name : school?.name
}

export function TeacherAdministratorInvitations() {
  const navigate = useNavigate()
  const { refreshProfile } = useAuth()
  const [invitations, setInvitations] = useState([])
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadInvitations = useCallback(async () => {
    setError('')
    try {
      setInvitations(await getMyAdministratorInvitations())
    } catch (loadError) {
      setError(loadError.message || 'Unable to load administrator invitations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadInvitations()
  }, [loadInvitations])

  async function respond(invitation, decision) {
    setError('')
    setMessage('')
    setBusyId(invitation.id)
    try {
      await authService.reauthenticate(password)
      await respondToAdministratorInvitation(invitation.school_id, invitation.id, decision)
      setPassword('')
      if (decision === 'accept') {
        await refreshProfile()
        navigate('/administration/settings', { replace: true })
        return
      }
      setMessage('Invitation declined.')
      await loadInvitations()
    } catch (actionError) {
      setError(actionError.message || 'Unable to respond to this invitation.')
    } finally {
      setBusyId('')
    }
  }

  if (loading)
    return <section className="succession-panel">Loading administrator invitations...</section>
  if (!invitations.length && !error) return null

  return (
    <section className="succession-panel" aria-labelledby="teacher-admin-invites-title">
      <h2 id="teacher-admin-invites-title">Administrator appointment invitations</h2>
      <p>
        Accepting transfers your account to school administrator and changes the current
        administrator to teacher.
      </p>
      {!invitations.length && error && (
        <p className="succession-error" role="alert">
          {error}
        </p>
      )}
      {invitations.map((invitation) => (
        <article className="succession-invitation" key={invitation.id}>
          <strong>
            {schoolName(invitation) || 'Your school'} invited you to become School Administrator.
          </strong>
          <small>Expires {new Date(invitation.expires_at).toLocaleDateString()}</small>
          <div className="succession-actions">
            <button
              type="button"
              disabled={!!busyId || !password}
              onClick={() => respond(invitation, 'accept')}
            >
              {busyId === invitation.id ? 'Confirming...' : 'Accept'}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={!!busyId || !password}
              onClick={() => respond(invitation, 'decline')}
            >
              Decline
            </button>
          </div>
        </article>
      ))}
      <label className="succession-password">
        Confirm your identity with your password
        <input
          autoComplete="current-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error && (
        <p className="succession-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="succession-success" role="status">
          {message}
        </p>
      )}
    </section>
  )
}

export default function AdministratorSuccession({ school }) {
  const [teachers, setTeachers] = useState([])
  const [invitations, setInvitations] = useState([])
  const [history, setHistory] = useState([])
  const [teacherUserId, setTeacherUserId] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    if (!school?.id) {
      setError('This account is not associated with a school.')
      setLoading(false)
      return
    }
    setError('')
    try {
      const data = await getAdministratorTransferData(school.id)
      setTeachers(data.teachers)
      setInvitations(data.invitations)
      setHistory(data.history)
    } catch (loadError) {
      setError(loadError.message || 'Unable to load administrator management.')
    } finally {
      setLoading(false)
    }
  }, [school?.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function runSensitiveAction(action, successMessage) {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await authService.reauthenticate(password)
      await action()
      setPassword('')
      setMessage(successMessage)
      await loadData()
    } catch (actionError) {
      setError(actionError.message || 'Unable to complete administrator management.')
    } finally {
      setBusy(false)
    }
  }

  if (loading)
    return <section className="succession-panel">Loading administrator management...</section>

  return (
    <section className="succession-panel" aria-labelledby="admin-succession-title">
      <h2 id="admin-succession-title">Administrator Management</h2>
      <p>
        Invite an active teacher from this school. Their acceptance atomically transfers the
        administrator role.
      </p>

      <div className="succession-invite-form">
        <label>
          Existing teacher
          <select value={teacherUserId} onChange={(event) => setTeacherUserId(event.target.value)}>
            <option value="">Select a teacher</option>
            {teachers.map((teacher) => (
              <option key={teacher.user_id} value={teacher.user_id}>
                {teacher.full_name} ({teacher.email || teacher.staff_id})
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={busy || !teacherUserId || !password}
          onClick={() =>
            runSensitiveAction(
              () => inviteSchoolTeacher(school.id, teacherUserId),
              'Administrator invitation sent.',
            )
          }
        >
          Send invitation
        </button>
      </div>
      {!teachers.length && (
        <p className="succession-muted">No active teacher accounts are currently eligible.</p>
      )}

      {invitations.length > 0 && (
        <>
          <h3>Invitation history</h3>
          <ul className="succession-list">
            {invitations.map((invitation) => (
              <li key={invitation.id}>
                <span>
                  {invitation.teacher?.full_name || invitation.teacher?.email || 'Teacher'} ·{' '}
                  {invitation.status} · {new Date(invitation.created_at).toLocaleDateString()}
                </span>
                {invitation.status === 'pending' && (
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy || !password}
                    onClick={() =>
                      runSensitiveAction(
                        () => cancelAdministratorInvitation(school.id, invitation.id),
                        'Invitation cancelled.',
                      )
                    }
                  >
                    Cancel
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Administrator transfer history</h3>
      {history.length ? (
        <ul className="succession-list">
          {history.map((transfer) => (
            <li key={transfer.id}>
              <span>
                {transfer.previous_admin_name} → {transfer.new_admin_name}
              </span>
              <small>{new Date(transfer.transferred_at).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="succession-muted">No administrator transfers have been recorded.</p>
      )}

      <label className="succession-password">
        Confirm your identity with your password before sensitive actions
        <input
          autoComplete="current-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error && (
        <p className="succession-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="succession-success" role="status">
          {message}
        </p>
      )}
    </section>
  )
}
