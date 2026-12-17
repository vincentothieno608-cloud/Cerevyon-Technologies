// components/DashboardTopBar.jsx — Top bar used on Dashboard + pillar pages
import { useNavigate } from 'react-router-dom'
import { FiSearch, FiLogOut, FiArrowLeft } from 'react-icons/fi'
import { FaGraduationCap, FaBell } from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'

export default function DashboardTopBar({
  search,
  setSearch,
  showBack = false,
  showSearch = true,
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const name = user?.name || user?.email?.split('@')[0] || 'User'
  const role = user?.role || 'student'
  async function handleLogout() {
    await logout()
    navigate('/', { replace: true })
  }
  return (
    <header className="dash-top">
      <div className="dash-brand">
        {showBack && (
          <button className="dash-back" onClick={() => navigate('/dashboard')}>
            <FiArrowLeft /> Back
          </button>
        )}
        <span className="dash-logo">
          <FaGraduationCap />
        </span>
        <div>
          <strong>CEREVYON</strong>
          <small>TECHNOLOGIES</small>
        </div>
      </div>
      {showSearch && (
        <div className="dash-search">
          <FiSearch />
          <input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}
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
  )
}
