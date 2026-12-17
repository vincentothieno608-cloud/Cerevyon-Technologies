import React from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { FiLogIn, FiUserPlus } from 'react-icons/fi'
import '../Auth.css'

export default function CompanyAccess() {
  const location = useLocation()
  const initialized = location.state?.initialized
  if (typeof initialized !== 'boolean') return <Navigate to="/login" replace />

  return (
    <div className="auth-page">
      <section className="auth-card">
        <div className="auth-logo">
          <FiLogIn size={24} />
        </div>
        <h1>Company Admin access</h1>
        {initialized ? (
          <>
            <p className="sub">
              Company setup is complete. Sign in with your individual company account.
            </p>
            <Link className="auth-btn" to="/company/login">
              Sign In
            </Link>
          </>
        ) : (
          <>
            <p className="sub">
              No owner account exists yet. Create the initial Company Admin account to initialize
              the portal.
            </p>
            <Link className="auth-btn" to="/company/enroll">
              <FiUserPlus /> Create owner account
            </Link>
          </>
        )}
      </section>
    </div>
  )
}
