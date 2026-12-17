import React from 'react'
export default function KpiCard({ label, value }) {
  return (
    <div className="card kpi">
      <span>{label}</span>
      <b>{typeof value === 'number' ? value.toLocaleString() : value}</b>
    </div>
  )
}
