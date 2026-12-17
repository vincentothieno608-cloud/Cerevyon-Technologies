// ForgotPassword.jsx — react-icons version
import React from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiMail, FiKey, FiArrowLeft, FiSend } from 'react-icons/fi'
import * as authService from '../services/authService'
import { sanitizeEmailInput } from '../utils/sanitizeEmailInput'
import './Auth.css'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    const normalizedEmail = sanitizeEmailInput(email).toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return setError('Please enter a valid email address.')
    }
    setLoading(true)
    try {
      const res = await authService.forgotPassword(normalizedEmail)
      setSuccess(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request a password reset.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-logo">
          <FiKey size={24} />
        </div>
        <h1>Forgot password?</h1>
        <p className="sub">
          Enter your email and we&apos;ll send you a link to reset your password.
        </p>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="auth-success" role="status">
            {success}
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="fp-email">Email address</label>
          <div className="with-icon">
            <FiMail className="field-icon" />
            <input
              id="fp-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
        </div>
        <button className="auth-btn" disabled={loading}>
          <FiSend /> {loading ? 'Sending...' : 'Send reset link'}
        </button>
        <p className="auth-footer">
          <Link className="auth-link" to="/login">
            <FiArrowLeft /> Back to login
          </Link>
        </p>
      </form>
    </div>
  )
}
