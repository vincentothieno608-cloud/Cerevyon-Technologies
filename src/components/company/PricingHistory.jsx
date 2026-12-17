import React from 'react'
export default function PricingHistory({ items = [] }) {
  return (
    <div className="card">
      <h3>Price History — rate only, minimum never changes</h3>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Changed by</th>
            <th>Old rate</th>
            <th>New rate</th>
            <th>Effective from</th>
          </tr>
        </thead>
        <tbody>
          {items.map((h, i) => (
            <tr key={i}>
              <td>{h.date || h.created_at?.slice(0, 10)}</td>
              <td>{h.changedBy || h.changed_by}</td>
              <td>KES {h.oldRate || h.old_rate}</td>
              <td>KES {h.newRate || h.new_rate}</td>
              <td>{h.effectiveFrom || h.effective_from}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
