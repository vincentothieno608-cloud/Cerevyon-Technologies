import React from 'react'
export default function RoleBanner({ role }) {
  if (role === 'Super Admin')
    return (
      <div className="card" style={{ background: 'var(--brand-50)' }}>
        <b>You are Super Admin — you can change the rate per student and save.</b>
      </div>
    )
  return (
    <div className="card" style={{ background: 'var(--warning-bg)' }}>
      <b>View only — {role}. Only Super Admin can change the rate. Save is locked.</b>
    </div>
  )
}
