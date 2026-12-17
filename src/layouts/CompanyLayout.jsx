import React, { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import Sidebar from '../components/company/Sidebar'
import CompanyHeader from '../components/company/CompanyHeader'
import '../styles/company-admin.css'
import { useAuth } from '../context/AuthContext'

export default function CompanyLayout() {
  const { user, loading, isAuthenticated, loadCompanyAccess } = useAuth()
  const [accessResolved, setAccessResolved] = useState(false)
  const [accessError, setAccessError] = useState('')

  useEffect(() => {
    if (loading || !isAuthenticated || user?.companyRole) {
      setAccessResolved(true)
      return undefined
    }

    let active = true
    setAccessResolved(false)
    setAccessError('')
    loadCompanyAccess()
      .then((role) => {
        if (active && !role)
          setAccessError('This account does not have active company-admin access.')
      })
      .catch((error) => {
        if (active) setAccessError(error.message || 'Unable to verify company-admin access.')
      })
      .finally(() => {
        if (active) setAccessResolved(true)
      })

    return () => {
      active = false
    }
  }, [loading, isAuthenticated, user?.companyRole, loadCompanyAccess])

  if (loading) return null
  if (!isAuthenticated) return <Navigate to="/company/login" replace />
  if (!user?.companyRole && !accessResolved)
    return (
      <div className="company-access-loading" role="status">
        Checking company access…
      </div>
    )
  if (!user?.companyRole)
    return <Navigate to="/company/login" replace state={{ companyAccessError: accessError }} />
  return (
    <div className="company-shell">
      <Sidebar pending={3} />
      <main className="company-main">
        <CompanyHeader />
        <div className="company-content">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
