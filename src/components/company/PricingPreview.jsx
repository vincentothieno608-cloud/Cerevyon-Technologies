import React from 'react'
import { MINIMUM, calculateTotal } from '../../services/pricingService'
export default function PricingPreview({ students, plan, pricing }) {
  const calc = students * pricing.rate
  const total = calculateTotal(students, pricing.rate)
  return (
    <div className="card">
      <h3>Preview — what a school will see</h3>
      <div className="card" style={{ background: 'var(--brand-25)' }}>
        <div className="logo">CEREVYON</div>
        <h3>
          {plan} — {students} students
        </h3>
        <p>
          {students} × KES {pricing.rate} = KES {calc.toLocaleString()} per term{' '}
          {calc < MINIMUM
            ? `(below minimum, so you pay minimum KES ${MINIMUM.toLocaleString()})`
            : '(above minimum)'}
        </p>
        <h3>Total: KES {total.toLocaleString()} / term</h3>
        <p className="muted">
          Pay via M-Pesa — Paybill 400200 • Account = School Code e.g. CRV-1023
        </p>
        <button className="btn">Pay KES {total.toLocaleString()}</button>
      </div>
    </div>
  )
}
