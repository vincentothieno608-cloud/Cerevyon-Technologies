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

      <h3 style={{ marginTop: 16 }}>Subscription payment details (phone / M-Pesa)</h3>
      <label>Payment phone number (where schools send M-Pesa)</label>
      <input
        value={pricing.paymentPhone || ''}
        disabled={disabled}
        placeholder="e.g. 0712345678"
        onChange={(e) => setPricing({ ...pricing, paymentPhone: e.target.value })}
      />
      <label>Payment name shown to schools</label>
      <input
        value={pricing.paymentName || ''}
        disabled={disabled}
        placeholder="CEREVYON Technologies"
        onChange={(e) => setPricing({ ...pricing, paymentName: e.target.value })}
      />
      <label>Payment note / instructions</label>
      <input
        value={pricing.paymentNote || ''}
        disabled={disabled}
        placeholder="e.g. Use your school code as the M-Pesa reference"
        onChange={(e) => setPricing({ ...pricing, paymentNote: e.target.value })}
      />

      <label>Till number (M-Pesa Goods & Services) — optional</label>
      <input
        value={pricing.tillNumber || ''}
        disabled={disabled}
        placeholder="e.g. 123456"
        onChange={(e) => setPricing({ ...pricing, tillNumber: e.target.value })}
      />
      <label>Paybill number — optional (when available)</label>
      <input
        value={pricing.paybillNumber || ''}
        disabled={disabled}
        placeholder="e.g. 400200"
        onChange={(e) => setPricing({ ...pricing, paybillNumber: e.target.value })}
      />
      <label>Paybill account instructions</label>
      <input
        value={pricing.paybillAccountNote || ''}
        disabled={disabled}
        placeholder="e.g. Account = School Code"
        onChange={(e) => setPricing({ ...pricing, paybillAccountNote: e.target.value })}
      />
      <p className="muted">
        Example: 240 students × {pricing.rate} = {(240 * pricing.rate).toLocaleString()} → pays KES{' '}
        {calculateTotal(240, pricing.rate).toLocaleString()}
      </p>
    </div>
  )
}
