// Signup.jsx — Light-green responsive registration page
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiUser, FiMail, FiPhone, FiLock, FiEye, FiEyeOff, FiUserPlus } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { sanitizeEmailInput } from '../utils/sanitizeEmailInput'
import { stashPendingSchoolCode } from '../services/registrationService'
import './Auth.css'

const ROLES = [
  { value: 'teacher', label: 'Teacher' },
  { value: 'parent', label: 'Parent / Student account' },
]

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [schoolCode, setSchoolCode] = useState('')
  const [role, setRole] = useState('parent')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const normalizedName = fullName.trim()
    const normalizedEmail = sanitizeEmailInput(email)

    if (normalizedName.length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setError('Please enter a valid phone number.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (!agree) {
      setError('Please agree to the terms before creating your account.')
      return
    }

    setLoading(true)
    try {
      const result = await signup({
        fullName: normalizedName,
        email: normalizedEmail,
        phone: phone.trim(),
        password,
        role,
      })
      const trimmedSchoolCode = schoolCode.trim()
      if (trimmedSchoolCode) stashPendingSchoolCode(trimmedSchoolCode)
      if (result.needsEmailConfirmation) {
        setSuccess(
          trimmedSchoolCode
            ? 'Account created. Confirm your email, then sign in - we will direct you to your school using your code and phone number.'
            : 'Account created. Confirm your email, then sign in to connect with your school.',
        )
      } else {
        navigate('/registration', {
          replace: true,
          state: trimmedSchoolCode ? { schoolCode: trimmedSchoolCode } : undefined,
        })
      }
    } catch (signupError) {
      setError(
        signupError instanceof Error
          ? signupError.message
          : 'Account creation failed. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-logo">
          <FiUserPlus size={24} />
        </div>
        <h1>Create your account</h1>
        <p className="sub">Join CEREVYON to manage your school experience</p>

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
          <label htmlFor="fullName">Full name</label>
          <div className="with-icon">
            <FiUser className="field-icon" />
            <input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="Your full name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              autoComplete="name"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <div className="with-icon">
            <FiMail className="field-icon" />
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(sanitizeEmailInput(event.target.value))}
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="phone">Phone number</label>
          <div className="with-icon">
            <FiPhone className="field-icon" />
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="Your mobile number"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="schoolCode">School code</label>
          <input
            id="schoolCode"
            name="schoolCode"
            placeholder="e.g. ECS-2026-001 (from your school office)"
            value={schoolCode}
            onChange={(event) => setSchoolCode(event.target.value)}
          />
          <span className="auth-hint">
            Optional. Your school&apos;s CEREVYON code - used with your phone number to direct you
            to your school portal.
          </span>
        </div>

        <div className="auth-field">
          <label htmlFor="role">I am a</label>
          <select
            id="role"
            name="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            {ROLES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>
          <div className="with-icon with-eye">
            <FiLock className="field-icon" />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 6 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FiEyeOff size={19} /> : <FiEye size={19} />}
            </button>
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="confirm">Confirm password</label>
          <div className="with-icon with-eye">
            <FiLock className="field-icon" />
            <input
              id="confirm"
              name="confirm"
              type={showConfirm ? 'text' : 'password'}
              placeholder="Re-enter your password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShowConfirm((shown) => !shown)}
              aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
            >
              {showConfirm ? <FiEyeOff size={19} /> : <FiEye size={19} />}
            </button>
          </div>
        </div>

        <label className="auth-terms">
          <input
            type="checkbox"
            checked={agree}
            onChange={(event) => setAgree(event.target.checked)}
          />
          <span>I agree to the terms and privacy policy.</span>
        </label>

        <button className="auth-btn" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </button>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link className="auth-link" to="/login">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
