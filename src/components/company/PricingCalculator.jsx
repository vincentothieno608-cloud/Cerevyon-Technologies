import React from 'react'
import { FaSyncAlt } from 'react-icons/fa'
import { MINIMUM, calculateTotal } from '../../services/pricingService'
export default function PricingCalculator({
  students,
  setStudents,
  plan,
  setPlan,
  pricing,
  liveStudents,
  onRefreshLive,
}) {
  const calc = students * pricing.rate
  const total = calculateTotal(students, pricing.rate)
  const usesMin = calc < MINIMUM
  const synced = liveStudents != null && students === liveStudents
  return (
    <div className="card">
      <h3>Price Calculator</h3>
      <div className="row2">
        <div>
          <label>Number of students</label>
          <input
            type="number"
            value={students}
            onChange={(e) => setStudents(parseInt(e.target.value || '0', 10))}
          />
          <p className="calc-live-note">
            {liveStudents == null
              ? 'Loading live platform count...'
              : synced
                ? `Auto-synced: ${liveStudents} active students across all schools. Adds when schools register students; subtracts when Grade 12 students finish school.`
                : `Live platform count: ${liveStudents}. Your figure differs — press Sync to use the live count.`}
          </p>
          {onRefreshLive ? (
            <button type="button" className="calc-sync-btn" onClick={onRefreshLive}>
              <FaSyncAlt /> Sync live count
            </button>
          ) : null}
        </div>
        <div>
          <label>Plan</label>
          <select value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option>Standard</option>
            <option>Premium</option>
          </select>
        </div>
      </div>
      <div className="calc-box">
        <p>
          Students: <b>{students}</b> • Plan: <b>{plan}</b> • Per term
        </p>
        <p>
          Calculation: {students} × {pricing.rate} = KES {calc.toLocaleString()}
        </p>
        <p>
          Minimum check: {calc.toLocaleString()}{' '}
          {usesMin
            ? `< ${MINIMUM.toLocaleString()} — minimum applies`
            : `> ${MINIMUM.toLocaleString()} — pay calculation`}
        </p>
        <h3>Total to pay: KES {total.toLocaleString()} / term</h3>
      </div>
      <style>{`
        .calc-live-note {
          margin: 6px 0 0;
          font-size: 0.78rem;
          line-height: 1.4;
          color: #667085;
        }
        .calc-sync-btn {
          margin-top: 8px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 0.82rem;
          font-weight: 600;
          color: #1f2a37;
          cursor: pointer;
        }
        .calc-sync-btn:hover {
          border-color: var(--brand-600, #2e7d32);
          color: var(--brand-600, #2e7d32);
        }
      `}</style>
    </div>
  )
}
