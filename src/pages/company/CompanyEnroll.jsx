import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiKey, FiLock, FiMail, FiUserPlus } from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { bootstrapCompanyAccount } from '../../services/companyService'
import { sanitizeEmailInput } from '../../utils/sanitizeEmailInput'
import '../Auth.css'

export default function CompanyEnroll() {
  const { signup, login, logout } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    code: '',
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [needsPasswordReset, setNeedsPasswordReset] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setNeedsPasswordReset(false)
    if (
      form.name.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ||
      form.password.length < 8 ||
      form.password !== form.confirmPassword ||
      !/^\d{18}$/.test(form.code)
    ) {
      setError(
        'Enter your name, a valid email, matching passwords of at least 8 characters, and the 18-digit authorization code.',
      )
      return
    }
    setLoading(true)
    let hasSignupSession = false
    try {
      let result
      try {
        result = await signup({ fullName: form.name, email: form.email, password: form.password })
      } catch (signupError) {
        if (!/already exists/i.test(signupError.message || '')) throw signupError
        try {
          await login({ email: form.email, password: form.password, remember: true })
        } catch (loginError) {
          if (/email or password is incorrect/i.test(loginError.message || '')) {
            setNeedsPasswordReset(true)
            throw new Error(
              'This email already has an account. Enter its current password here, or reset the password before continuing.',
            )
          }
          throw loginError
        }
        result = { session: true, needsEmailConfirmation: false }
      }
      hasSignupSession = Boolean(result.session)
      await bootstrapCompanyAccount({ name: form.name, email: form.email, code: form.code })
      setForm((current) => ({ ...current, code: '' }))
      if (!result.needsEmailConfirmation) await logout()
      if (result.needsEmailConfirmation) {
        setMessage(
          'Owner enrollment reserved. Confirm your email, then sign in using the Company Admin portal.',
        )
        return
      }
      setMessage('Owner enrollment reserved. Sign in using the Company Admin portal.')
    } catch (enrollError) {
      if (hasSignupSession) {
        try {
          await logout()
        } catch (logoutError) {
          setError(
            `${enrollError.message || 'Company enrollment failed.'} Sign out manually before continuing.`,
          )
          return
        }
      }
      setError(enrollError.message || 'Company enrollment failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="auth-logo">
          <FiUserPlus size={24} />
        </div>
        <h1>Initial company enrollment</h1>
        <p className="sub">
          This one-time enrollment creates the initial Company Admin owner. After setup, additional
          staff must be invited.
        </p>
        {error && (
          <div className="auth-error" role="alert">
            {error}
            {needsPasswordReset && (
              <>
                {' '}
                <Link className="auth-link" to="/forgot-password">
                  Reset password
                </Link>
                , then return here to finish enrollment.
              </>
            )}
          </div>
        )}
        {message && (
          <div className="auth-success" role="status">
            {message}
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="enroll-name">Full name</label>
          <div className="with-icon">
            <FiUserPlus className="field-icon" />
            <input
              id="enroll-name"
              autoComplete="name"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="enroll-email">Email address</label>
          <div className="with-icon">
            <FiMail className="field-icon" />
            <input
              id="enroll-email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: sanitizeEmailInput(event.target.value) })
              }
            />
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="enroll-password">Password</label>
          <div className="with-icon">
            <FiLock className="field-icon" />
            <input
              id="enroll-password"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </div>
          <small>
            Use a new password for a new account, or your current password for an existing account.
          </small>
        </div>
        <div className="auth-field">
          <label htmlFor="enroll-confirm-password">Confirm password</label>
          <div className="with-icon">
            <FiLock className="field-icon" />
            <input
              id="enroll-confirm-password"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
            />
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="enroll-code">18-digit authorization code</label>
          <div className="with-icon">
            <FiKey className="field-icon" />
            <input
              id="enroll-code"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={18}
              required
              value={form.code}
              onChange={(event) =>
                setForm({ ...form, code: event.target.value.replace(/\D/g, '').slice(0, 18) })
              }
            />
          </div>
        </div>
        <button className="auth-btn" disabled={loading}>
          {loading ? 'Enrolling...' : 'Create company account'}
        </button>
        <p className="auth-footer">
          Already enrolled?{' '}
          <Link className="auth-link" to="/company/login">
            Company sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
