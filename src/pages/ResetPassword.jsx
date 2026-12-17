// ResetPassword.jsx — react-icons version
import React from 'react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiLock, FiEye, FiEyeOff, FiRefreshCw, FiArrowLeft } from 'react-icons/fi'
import * as authService from '../services/authService'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

export default function ResetPassword() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!success) return undefined
    const timeoutId = setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
    return () => clearTimeout(timeoutId)
  }, [success, navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!user) return setError('This reset link is invalid or expired. Request a new one.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (password !== confirm) return setError('Passwords do not match.')
    setLoading(true)
    try {
      const res = await authService.resetPassword(password)
      setSuccess(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset your password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-logo">
          <FiRefreshCw size={24} />
        </div>
        <h1>Reset password</h1>
        <p className="sub">Choose a new password for your account.</p>
        {!authLoading && !user && (
          <div className="auth-error" role="alert">
            Reset link is missing or expired. <Link to="/forgot-password">Request a new one</Link>.
          </div>
        )}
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
          <label htmlFor="new-password">New password</label>
          <div className="with-icon with-eye">
            <FiLock className="field-icon" />
            <input
              id="new-password"
              type={show ? 'text' : 'password'}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShow((visible) => !visible)}
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <FiEyeOff size={19} /> : <FiEye size={19} />}
            </button>
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <div className="with-icon">
            <FiLock className="field-icon" />
            <input
              id="confirm-password"
              type={show ? 'text' : 'password'}
              placeholder="Re-enter your new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>
        </div>
        <button className="auth-btn" disabled={loading || authLoading || !user}>
          {loading ? 'Resetting...' : 'Reset password'}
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
