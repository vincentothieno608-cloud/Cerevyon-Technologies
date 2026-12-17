import React, { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getSystemStatus } from '../../services/companyService'
export default function Sidebar({ pending = 0 }) {
  const { user } = useAuth()
  const role = user?.companyRole
  const [health, setHealth] = useState(null)
  const [healthError, setHealthError] = useState('')
  useEffect(() => {
    let active = true
    getSystemStatus()
      .then((result) => {
        if (active) setHealth(result)
      })
      .catch((error) => {
        if (active) setHealthError(error.message || 'Unable to load platform health.')
      })
    return () => {
      active = false
    }
  }, [])
  const healthy =
    health &&
    [health.web, health.db, health.storage].every(
      (value) => String(value || '').toLowerCase() === 'operational',
    )
  const link = (to, label, badge) => (
    <NavLink to={to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
      {label}
      {badge !== undefined && <span className="badge">{badge}</span>}
    </NavLink>
  )
  return (
    <aside className="sidebar company-sidebar">
      <div className="company-logo">
        CEREVYON<small>Technologies Admin</small>
        {role && <small>{role}</small>}
      </div>
      <p className="nav-head">PLATFORM</p>
      {link('/company', 'Overview')}
      {link('/company/schools', 'Schools')}
      {link('/company/requests', 'School requests', pending)}
      {['Finance', 'Super Admin'].includes(role) && link('/company/billing', 'Plans & Billing')}
      <p className="nav-head">OPERATIONS</p>
      {link('/company/support', 'Support')}
      {['Technical', 'Super Admin'].includes(role) && link('/company/system', 'System & Flags')}
      {role === 'Super Admin' && link('/company/team', 'Team & Audit')}
      <div className="company-health" aria-live="polite">
        <b>Platform health</b>
        {healthError ? (
          <p className="err" role="alert">
            {healthError}
          </p>
        ) : health ? (
          <p className={healthy ? 'company-health-ok' : 'company-health-warning'}>
            {healthy
              ? 'All systems operational. No action needed.'
              : `Web: ${health.web || 'Unknown'} · DB: ${health.db || 'Unknown'} · Storage: ${health.storage || 'Unknown'}`}
          </p>
        ) : (
          <p role="status">Checking system status…</p>
        )}
      </div>
    </aside>
  )
}
