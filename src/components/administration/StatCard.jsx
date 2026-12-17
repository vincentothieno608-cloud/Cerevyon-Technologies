import React from 'react'
export default function StatCard({ label, value, icon }) {
  return (
    <div className="stat-card">
      <span className="stat-icon">{icon}</span>
      <div>
        <h3>{value}</h3>
        <p>{label}</p>
      </div>
    </div>
  )
}
