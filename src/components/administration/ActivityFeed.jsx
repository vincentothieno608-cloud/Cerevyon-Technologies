import React from 'react'
export default function ActivityFeed({ items = [] }) {
  if (!items.length) return <p className="admin-empty">No recent activity</p>
  return (
    <ul className="activity-feed">
      {items.map((a) => (
        <li key={a.id}>
          <strong>{a.action}</strong>
          <span>{a.detail}</span>
          <small>{new Date(a.created_at).toLocaleString()}</small>
        </li>
      ))}
    </ul>
  )
}
