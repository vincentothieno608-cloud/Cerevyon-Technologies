import React, { useEffect, useState } from 'react'
import { getPricing, calculateTotal, MINIMUM, formatKES } from '../../services/pricingService'

export default function SchoolTable({ schools = [], onManage }) {
  const [rate, setRate] = useState(100)

  // Get current editable rate from Super Admin settings
  // Minimum is NOT fetched — it is hard-coded as 10000 in pricingService.js
  useEffect(() => {
    getPricing()
      .then((d) => setRate(d.rate || 100))
      .catch(() => setRate(100))
  }, [])

  if (!schools.length) return <p className="muted">No schools match.</p>

  return (
    <div>
      <p className="muted">
        Rate: KES {rate} per student / term • Minimum: KES {MINIMUM.toLocaleString()} fixed • Total
        = MAX({MINIMUM.toLocaleString()}, Learners × {rate})
      </p>

      <table>
        <thead>
          <tr>
            <th>School</th>
            <th>County</th>
            <th>Plan</th>
            <th>Learners</th>
            <th>Total / term</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {schools.map((s) => {
            const learners = parseInt(s.learners || 0, 10)
            const calc = learners * rate
            const total = calculateTotal(learners, rate) // MAX(10000, learners x rate)
            const usesMin = calc < MINIMUM

            return (
              <tr key={s.id}>
                <td>
                  <b>{s.name}</b>
                  <br />
                  <span className="muted">{s.code}</span>
                </td>
                <td>{s.county}</td>
                <td>{s.plan}</td>
                <td>{learners.toLocaleString()}</td>
                <td>
                  <b>{formatKES(total)}</b>
                  <br />
                  <span className="muted">
                    {usesMin
                      ? `${learners} × ${rate} = ${calc.toLocaleString()} → minimum applies`
                      : `${learners} × ${rate} = ${total.toLocaleString()}`}
                  </span>
                </td>
                <td>
                  <span className={`pill ${s.status === 'Active' ? 'active' : 'susp'}`}>
                    {s.status}
                  </span>
                </td>
                <td>
                  <button className="btn ghost small" onClick={() => onManage(s)}>
                    Manage
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="muted" style={{ marginTop: 10 }}>
        Examples: 50 students = KES 10,000 minimum • 100 students = KES 10,000 • 240 students at
        rate {rate} = KES {calculateTotal(240, rate).toLocaleString()}
      </p>
    </div>
  )
}
