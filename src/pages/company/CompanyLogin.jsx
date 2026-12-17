import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FiLock, FiMail, FiLogIn } from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { sanitizeEmailInput } from '../../utils/sanitizeEmailInput'
import '../Auth.css'

export default function CompanyLogin() {
  const { login, logout, loadCompanyAccess } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(location.state?.companyAccessError || '')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login({ email: sanitizeEmailInput(email), password, remember: true })
      const companyRole = await loadCompanyAccess()
      if (!companyRole) {
        await logout()
        setError('This account does not have active company-admin access.')
        return
      }
      navigate('/company', { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Company sign-in failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="auth-logo">
          <FiLogIn size={24} />
        </div>
        <h1>Company Admin</h1>
        <p className="sub">Sign in with your company account.</p>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="company-email">Email address</label>
          <div className="with-icon">
            <FiMail className="field-icon" />
            <input
              id="company-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(sanitizeEmailInput(event.target.value))}
            />
          </div>
        </div>
        <div className="auth-field">
          <label htmlFor="company-password">Password</label>
          <div className="with-icon">
            <FiLock className="field-icon" />
            <input
              id="company-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        </div>
        <button className="auth-btn" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
        <p className="auth-footer">
          <Link className="auth-link" to="/company/enroll">
            Initial company enrollment
          </Link>
        </p>
      </form>
    </div>
  )
}
