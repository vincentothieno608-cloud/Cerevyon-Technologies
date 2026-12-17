import React from 'react'
import { MINIMUM, calculateTotal } from '../../services/pricingService'
export default function PricingCalculator({ students, setStudents, plan, setPlan, pricing }) {
  const calc = students * pricing.rate
  const total = calculateTotal(students, pricing.rate)
  const usesMin = calc < MINIMUM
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
    </div>
  )
}
