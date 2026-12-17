import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as authService from '../services/authService'
import './Auth.css'

export default function SchoolAdminInvitation() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user?.fullName) setFullName(user.fullName)
  }, [user?.fullName])

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!user) {
      setError('Open the invitation link from the School Admin invitation email.')
      return
    }
    if (fullName.trim().length < 2) {
      setError('Enter your full name.')
      return
    }
    if (password.length < 8 || password !== confirmPassword) {
      setError('Choose a password with at least 8 characters and enter it the same way twice.')
      return
    }
    setLoading(true)
    try {
      await authService.acceptSchoolAdminInvitation({ fullName, password })
      navigate('/school-admin/requests', { replace: true })
    } catch (acceptError) {
      setError(acceptError.message || 'Unable to accept this invitation.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Accept School Admin invitation</h1>
        <p className="sub">Create your account to administer your school on CEREVYON.</p>
        {!authLoading && !user && (
          <div className="auth-error" role="alert">
            Invitation session missing or expired. Open the latest link from your invitation email,
            or <Link to="/login">sign in</Link>.
          </div>
        )}
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="school-admin-name">Full name</label>
          <input
            id="school-admin-name"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label htmlFor="school-admin-email">Invitation email</label>
          <input id="school-admin-email" type="email" value={user?.email || ''} readOnly />
        </div>
        <div className="auth-field">
          <label htmlFor="school-admin-password">Create password</label>
          <input
            id="school-admin-password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        <div className="auth-field">
          <label htmlFor="school-admin-confirm">Confirm password</label>
          <input
            id="school-admin-confirm"
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>
        <button className="auth-btn" disabled={loading || authLoading || !user}>
          {loading ? 'Accepting invitation...' : 'Create School Admin account'}
        </button>
      </form>
    </div>
  )
}
