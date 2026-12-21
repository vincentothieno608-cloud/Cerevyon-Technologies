// ProtectedRoute.jsx — Blocks unauthenticated users
import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ROLE_ALIASES = new Map([
  ['admin', 'school_admin'],
  ['major admin', 'school_admin'],
  ['principal', 'school_admin'],
  ['deputy', 'school_admin'],
  ['school administrator', 'school_admin'],
  ['school_admin', 'school_admin'],
  ['teacher', 'teacher'],
  ['parent', 'parent'],
  ['student', 'student'],
  ['board member', 'board_member'],
  ['non teaching', 'non_teaching'],
])

function normalizeRole(role) {
  const key = String(role || '')
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
  return ROLE_ALIASES.get(key) || ROLE_ALIASES.get(key.replace(/\s+/g, '_')) || null
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, loading, error, user } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          fontFamily: 'system-ui',
        }}
      >
        Loading...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (allowedRoles) {
    const role = normalizeRole(user?.role)
    const permitted = allowedRoles.some((allowedRole) => normalizeRole(allowedRole) === role)
    if (!permitted) {
      return <Navigate to={role ? '/dashboard' : '/login'} replace />
    }
  }

  return (
    <>
      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}
      {children}
    </>
  )
}
