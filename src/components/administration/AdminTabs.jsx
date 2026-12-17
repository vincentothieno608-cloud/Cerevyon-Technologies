import React from 'react'
export default function AdminTabs({ tabs, active, onChange }) {
  return (
    <div className="admin-tabs">
      {tabs.map((t) => (
        <button
          key={t.key}
          className={active === t.key ? 'admin-tab active' : 'admin-tab'}
          onClick={() => onChange(t.key)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
