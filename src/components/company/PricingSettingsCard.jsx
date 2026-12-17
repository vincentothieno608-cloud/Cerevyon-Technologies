import React from 'react'
import { MINIMUM, calculateTotal } from '../../services/pricingService'
export default function PricingSettingsCard({ pricing, setPricing, disabled }) {
  return (
    <div className="card">
      <h3>Pricing Settings — Super Admin only</h3>
      <label>Rate per student per term (KES) — EDITABLE by Super Admin only</label>
      <input
        type="number"
        value={pricing.rate}
        disabled={disabled}
        title={disabled ? 'Only Super Admin can change prices' : ''}
        onChange={(e) => setPricing({ ...pricing, rate: parseInt(e.target.value || '0', 10) })}
      />
      <div className="card" style={{ background: 'var(--brand-25)' }}>
        <b>Minimum per term: KES {MINIMUM.toLocaleString()} (fixed — cannot be changed)</b>
        <p className="muted">Hard-coded. No input for minimum anywhere.</p>
      </div>
      <div className="formula">
        Total per term = MAX( KES {MINIMUM.toLocaleString()} fixed , Students × KES{' '}
        {pricing.rate.toLocaleString()} editable )
      </div>
      <p className="muted">
        Example: 240 students × {pricing.rate} = {(240 * pricing.rate).toLocaleString()} → pays KES{' '}
        {calculateTotal(240, pricing.rate).toLocaleString()}
      </p>
    </div>
  )
}
