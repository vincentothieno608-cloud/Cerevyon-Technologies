// components/ComingSoon.jsx — Locked Finance page
import { FiLock } from 'react-icons/fi'
export default function ComingSoon({
  title = 'FINANCE',
  desc = 'School fees, payments, M-Pesa integration, expenses, budgets, payroll and financial reporting.',
}) {
  return (
    <div className="coming-soon-box">
      <span className="coming-icon">
        <FiLock />
      </span>
      <span className="coming-badge">COMING SOON</span>
      <h1>{title}</h1>
      <p>{desc}</p>
      <p className="coming-note">We are building this next. For now, explore Academics.</p>
    </div>
  )
}
