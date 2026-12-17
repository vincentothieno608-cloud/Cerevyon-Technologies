import React from 'react'
import { MINIMUM } from '../../services/pricingService'
export default function PricingHowItApplies() {
  return (
    <div className="card">
      <h3>How pricing applies</h3>
      <ul>
        <li>
          Each school pays Rate per student per term (editable by Super Admin), minimum KES{' '}
          {MINIMUM.toLocaleString()} per term (fixed, hard-coded).
        </li>
        <li>Based on current learner count at onboarding / renewal.</li>
        <li>If learner count or Rate changes, next term total changes.</li>
        <li>Already-paid invoices do not change.</li>
        <li>
          Standard and Premium use the same formula for now. Premium adds Analytics, AI Learning +
          Timetable features.
        </li>
      </ul>
    </div>
  )
}
