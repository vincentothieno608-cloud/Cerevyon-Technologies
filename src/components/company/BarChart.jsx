import React from 'react'
export default function BarChart({ data = [] }) {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return (
    <div className="card">
      <h3>New schools per month</h3>
      <div className="bars">
        {data.map((v, i) => (
          <div key={i} className="bar" style={{ height: v * 32 + 'px' }}>
            {v}
          </div>
        ))}
      </div>
      <div className="barlab">
        {months.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </div>
  )
}
