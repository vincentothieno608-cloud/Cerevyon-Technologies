// Dashboard.jsx — Shows the features the CEREVYON platform has
// Same light-green system, react-icons only, responsive
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiSearch, FiLogOut, FiArrowRight, FiCheck, FiKey } from 'react-icons/fi'
import { FaUsers, FaCalendarCheck, FaWallet, FaBell, FaGraduationCap } from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'
import * as authService from '../services/authService'
import ParentDashboard from './ParentDashboard'
import { TeacherAdministratorInvitations } from './administration/settings/AdministratorSuccession'
import AnnouncementsFeed from '../components/AnnouncementsFeed'
import NotificationPrompt from '../components/NotificationPrompt'
import BoardPortal from './BoardPortal'
import NonTeachingPortal from './NonTeachingPortal'
import './Dashboard.css'

const ALL_FEATURES = [
  {
    icon: <FaGraduationCap />,
    title: 'Academics',
    desc: 'Open Analytics, AI Learning, and Timetable tools.',
    tag: 'Academics',
    status: 'Live',
    color: 'var(--info-accent)',
    path: '/academics',
  },
  {
    icon: <FaUsers />,
    title: 'Administration',
    desc: 'Manage students, staff, classes and school operations.',
    tag: 'Administration',
    status: 'Live',
    color: 'var(--brand-600)',
    path: '/administration',
  },
  {
    icon: <FaWallet />,
    title: 'Finance',
    desc: 'Fees, invoices and payment tracking.',
    tag: 'Finance',
    status: 'Coming soon',
    color: '#d97706',
  },
]

const FILTERS = ['All', 'Academics', 'Administration', 'Finance']

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [passkeyLoading, setPasskeyLoading] = useState(false)
  const [passkeyError, setPasskeyError] = useState('')
  const [passkeySuccess, setPasskeySuccess] = useState('')

  const role = user?.role || ''
  const name = user?.name || user?.email?.split('@')[0] || 'User'

  const availableFeatures = [
    'school_admin',
    'admin',
    'Major Admin',
    'principal',
    'deputy',
  ].includes(role)
    ? ALL_FEATURES
    : role === 'teacher'
      ? ALL_FEATURES.filter((feature) => feature.tag === 'Academics')
      : []

  const filtered = availableFeatures.filter((f) => {
    const matchesFilter = filter === 'All' || f.tag === filter
    const matchesSearch = (f.title + f.desc).toLowerCase().includes(search.toLowerCase())
    return matchesFilter && matchesSearch
  })
  const liveFeatureCount = availableFeatures.filter((feature) => feature.status === 'Live').length
  const comingSoonFeatureCount = availableFeatures.length - liveFeatureCount

  async function handleLogout() {
    await logout()
    navigate('/', { replace: true })
  }

  async function handleAddPasskey() {
    setPasskeyError('')
    setPasskeySuccess('')
    setPasskeyLoading(true)
    try {
      const passkey = await authService.registerPasskey()
      setPasskeySuccess(
        `Passkey added${passkey.friendly_name ? `: ${passkey.friendly_name}` : ''}.`,
      )
    } catch (error) {
      setPasskeyError(error instanceof Error ? error.message : 'Could not add a passkey.')
    } finally {
      setPasskeyLoading(false)
    }
  }

  if (role === 'parent' || role === 'student') return <ParentDashboard />
  if (role === 'board_member') return <BoardPortal />
  if (role === 'non_teaching') return <NonTeachingPortal />

  return (
    <div className="dash">
      {/* TOP BAR */}
      <header className="dash-top">
        <div className="dash-brand">
          <span className="dash-logo">
            <FaGraduationCap />
          </span>
          <div>
            <strong>CEREVYON</strong>
            <small>TECHNOLOGIES</small>
          </div>
        </div>
        <div className="dash-search">
          <FiSearch />
          <input
            placeholder="Search features..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="dash-user">
          <button className="dash-bell">
            <FaBell />
            <span className="dot" />
          </button>
          <div className="dash-avatar">{name.charAt(0).toUpperCase()}</div>
          <div className="dash-user-text">
            <strong>{name}</strong>
            <small>{role}</small>
          </div>
          <button className="dash-logout" onClick={handleLogout}>
            <FiLogOut /> Logout
          </button>
        </div>
      </header>

      <main className="dash-main">
        {/* WELCOME */}
        <section className="dash-welcome">
          <div>
            <span className="dash-role">{role} Dashboard</span>
            <h1>Welcome back, {name}</h1>
            <p>Here are all the features your CEREVYON platform has. Explore them below.</p>
          </div>
          <div className="dash-welcome-stats">
            <div>
              <b>{availableFeatures.length}</b>
              <span>Features</span>
            </div>
            <div>
              <b>{liveFeatureCount}</b>
              <span>Live now</span>
            </div>
            <div>
              <b>{comingSoonFeatureCount}</b>
              <span>Coming soon</span>
            </div>
          </div>
        </section>

        {role === 'teacher' && (
          <>
            <NotificationPrompt />
            <AnnouncementsFeed title="School announcements" />
            <TeacherAdministratorInvitations />
          </>
        )}

        {['school_admin', 'admin', 'Major Admin', 'principal', 'deputy'].includes(role) && (
          <section className="dash-security" aria-label="School verification">
            <div className="dash-security-icon">
              <FaUsers />
            </div>
            <div className="dash-security-copy">
              <h2>Review school requests</h2>
              <p>
                Verify teacher membership and parent-student relationships before granting access.
              </p>
            </div>
            <button
              className="dash-security-button"
              onClick={() => navigate('/school-admin/requests')}
            >
              Review requests
            </button>
          </section>
        )}

        <section className="dash-security" aria-labelledby="passkey-title">
          <div className="dash-security-icon">
            <FiKey />
          </div>
          <div className="dash-security-copy">
            <h2 id="passkey-title">Set up a passkey</h2>
            <p>Sign in securely with your device biometrics, screen lock, or a security key.</p>
            {passkeyError && (
              <p className="dash-security-error" role="alert">
                {passkeyError}
              </p>
            )}
            {passkeySuccess && (
              <p className="dash-security-success" role="status">
                {passkeySuccess}
              </p>
            )}
          </div>
          <button
            className="dash-security-button"
            onClick={handleAddPasskey}
            disabled={passkeyLoading}
          >
            {passkeyLoading ? 'Setting up...' : 'Add passkey'}
          </button>
        </section>

        {/* QUICK STATS */}
        <section className="dash-stats">
          <div>
            <FaUsers />
            <div>
              <b>500+</b>
              <span>Schools</span>
            </div>
          </div>
          <div>
            <FaGraduationCap />
            <div>
              <b>120k+</b>
              <span>Students</span>
            </div>
          </div>
          <div>
            <FaCalendarCheck />
            <div>
              <b>98%</b>
              <span>Attendance</span>
            </div>
          </div>
          <div>
            <FaWallet />
            <div>
              <b>99.9%</b>
              <span>Uptime</span>
            </div>
          </div>
        </section>

        {/* FILTERS */}
        <div className="dash-filters">
          {FILTERS.map((f) => (
            <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>

        {/* FEATURES GRID — THE MAIN PART */}
        <h2 className="dash-section-title">
          Platform Features <span>({filtered.length})</span>
        </h2>
        {filtered.length === 0 ? (
          <p className="dash-empty">No features found for “{search}”. Try another search.</p>
        ) : (
          <div className="dash-grid">
            {filtered.map((f) => (
              <article className="dash-card" key={f.title}>
                <div className="dash-card-top">
                  <span
                    className="dash-card-icon"
                    style={{ background: f.color + '22', color: f.color }}
                  >
                    {f.icon}
                  </span>
                  <span className={`dash-status ${f.status === 'Live' ? 'live' : 'soon'}`}>
                    {f.status === 'Live' ? <FiCheck /> : null} {f.status}
                  </span>
                </div>
                <span className="dash-tag">{f.tag}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                <button
                  className="dash-open"
                  onClick={() => f.path && navigate(f.path)}
                  disabled={!f.path}
                >
                  {f.path ? (
                    <>
                      Open <FiArrowRight />
                    </>
                  ) : (
                    'Coming soon'
                  )}
                </button>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
