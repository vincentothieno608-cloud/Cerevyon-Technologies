import React from 'react'
import { MINIMUM, calculateTotal } from '../../services/pricingService'
export default function PricingExamples({ pricing }) {
  const rows = [50, 80, 100, 150, 300, 500, 1000]
  return (
    <div className="card">
      <h3>Examples — using current rate KES {pricing.rate}</h3>
      <table>
        <thead>
          <tr>
            <th>Students</th>
            <th>Students × Rate</th>
            <th>Total to pay</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => {
            const calc = n * pricing.rate
            const total = calculateTotal(n, pricing.rate)
            return (
              <tr key={n}>
                <td>{n}</td>
                <td>KES {calc.toLocaleString()}</td>
                <td>
                  <b>KES {total.toLocaleString()}</b>
                </td>
                <td>{calc < MINIMUM ? 'Minimum applies' : 'Above minimum'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
