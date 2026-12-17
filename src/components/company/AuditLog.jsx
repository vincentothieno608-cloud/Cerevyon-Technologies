import React from 'react'
export default function AuditLog({ items = [] }) {
  return (
    <div className="card">
      <h3>Audit log — newest first</h3>
      <ul>
        {items.map((a, i) => (
          <li key={i}>
            <b>{a.when}</b> — {a.who}: {a.what}
          </li>
        ))}
      </ul>
    </div>
  )
}
