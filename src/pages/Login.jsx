// Login.jsx — Light green responsive login page (react-icons)
import React from 'react'
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { FiMail, FiLock, FiEye, FiEyeOff, FiLogIn, FiKey } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { sanitizeEmailInput } from '../utils/sanitizeEmailInput'
import * as authService from '../services/authService'
import { verifyCompanyGate } from '../services/companyService'
import './Auth.css'

export default function Login() {
  const { login, loginWithPasskey, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedFrom = location.state?.from
  const from =
    typeof requestedFrom === 'string' &&
    requestedFrom.startsWith('/') &&
    !requestedFrom.startsWith('//')
      ? requestedFrom
      : '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [canResendConfirmation, setCanResendConfirmation] = useState(false)

  async function getPostLoginPath(authUser) {
    if (from !== '/dashboard') return from
    // Pre-registered board members / non-teaching staff and phone-matched
    // teachers resolve to their portal on login. Fails soft for accounts
    // with no pre-registration.
    const portal = await authService.resolvePortalAccess().catch(() => null)
    await refreshProfile().catch(() => null)
    const profile = await authService.getProfile(authUser.id)
    if (profile?.role === 'board_member') return '/board'
    if (profile?.role === 'non_teaching') return '/staff-portal'
    if (portal === 'teacher') return '/dashboard'
    if (profile?.role === 'teacher') return '/registration'
    if (profile?.role === 'parent') return '/registration'
    if (profile?.role === 'school_admin') return '/school-admin/requests'
    return from
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setCanResendConfirmation(false)
    const normalizedEmail = sanitizeEmailInput(email)
    if (normalizedEmail.toLowerCase() === 'cerevyon technologies') {
      if (!/^\d{18}$/.test(password)) {
        return setError('Enter the 18-digit company authorization code.')
      }
      setLoading(true)
      try {
        const gate = await verifyCompanyGate(password)
        setPassword('')
        navigate('/company/access', { replace: true, state: gate })
      } catch (gateError) {
        setPassword('')
        setError(gateError.message || 'Company access could not be verified.')
      } finally {
        setLoading(false)
      }
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return setError('Please enter a valid email address.')
    }
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    setLoading(true)
    try {
      const signedInUser = await login({ email: normalizedEmail, password, remember })
      const nextPath = await getPostLoginPath(signedInUser)
      setSuccess('Signed in successfully!')
      setTimeout(() => navigate(nextPath, { replace: true }), 600)
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
      setCanResendConfirmation(err.code === 'email_not_confirmed')
    } finally {
      setLoading(false)
    }
  }

  async function handleResendConfirmation() {
    setError('')
    setSuccess('')
    const normalizedEmail = sanitizeEmailInput(email)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address before requesting another confirmation email.')
      return
    }

    setLoading(true)
    try {
      setSuccess(await authService.resendSignupConfirmation(normalizedEmail))
      setCanResendConfirmation(false)
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : 'Unable to resend the confirmation email.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function handlePasskey() {
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const signedInUser = await loginWithPasskey(remember)
      const nextPath = await getPostLoginPath(signedInUser)
      setSuccess('Signed in successfully!')
      setTimeout(() => navigate(nextPath, { replace: true }), 600)
    } catch (passkeyError) {
      setError(passkeyError instanceof Error ? passkeyError.message : 'Passkey sign-in failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-logo">
          <FiLogIn size={24} />
        </div>
        <h1>Welcome back</h1>
        <p className="sub">Sign in to your account to continue</p>

        {error && <div className="auth-error">{error}</div>}
        {canResendConfirmation && (
          <button
            className="auth-resend"
            type="button"
            onClick={handleResendConfirmation}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Resend confirmation email'}
          </button>
        )}
        {success && <div className="auth-success">{success}</div>}

        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <div className="with-icon">
            <FiMail className="field-icon" />
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(sanitizeEmailInput(e.target.value))}
              autoComplete="email"
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>
          <div className="with-icon with-eye">
            <FiLock className="field-icon" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                email.trim().toLowerCase() === 'cerevyon technologies' ? 'off' : 'current-password'
              }
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label="Toggle password"
            >
              {showPassword ? <FiEyeOff size={19} /> : <FiEye size={19} />}
            </button>
          </div>
        </div>

        <div className="auth-row">
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              style={{ accentColor: 'var(--brand-600)' }}
            />{' '}
            Remember me
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        <button className="auth-btn" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <div className="auth-divider">or</div>
        <button className="auth-passkey" type="button" onClick={handlePasskey} disabled={loading}>
          <FiKey /> {loading ? 'Waiting for passkey...' : 'Sign in with a passkey'}
        </button>

        <p className="auth-hint" style={{ textAlign: 'center', marginBottom: 12 }}>
          Parents &amp; teachers: sign up with your phone number and school code — we&apos;ll direct
          you to your school portal.
        </p>

        <p className="auth-footer">
          Don&apos;t have an account?{' '}
          <Link className="auth-link" to="/signup">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  )
}
