import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  getSchoolDetail,
  changePlan,
  toggleSchoolStatus,
  resetAdminPassword,
} from '../../services/companyService'
import { getPricing, calculateTotal, MINIMUM, formatKES } from '../../services/pricingService'
import { useToast } from '../../context/ToastContext'

export default function SchoolDetail() {
  const toast = useToast()
  const { id } = useParams()
  const [s, setS] = useState(null)
  const [plan, setPlan] = useState('')
  const [rate, setRate] = useState(100)
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    // Rate = editable by Super Admin only, from pricing settings
    // Minimum = hard-coded 10000 in pricingService.js, never fetched, never editable
    getPricing()
      .then((d) => setRate(d.rate || 100))
      .catch(() => setRate(100))

    getSchoolDetail(id)
      .then((d) => {
        setS(d)
        setPlan(d.plan)
      })
      .catch((error) => setLoadError(error.message || 'Unable to load this school.'))
  }, [id])

  if (!s) return <p role={loadError ? 'alert' : 'status'}>{loadError || 'Loading school...'}</p>

  const learners = parseInt(s.learners || 0, 10)
  const calc = learners * rate
  const total = calculateTotal(learners, rate) // MAX(10000, learners x rate)
  const usesMin = calc < MINIMUM

  return (
    <div>
      <h2>
        {s.name} — {s.code}
      </h2>

      <div className="card">
        <p>
          {s.county} • {s.school_type || 'School'} • School Admin: {s.admin_name || s.admin} (
          {s.admin_email || s.adminEmail}) • Learners: {learners.toLocaleString()} • Status:{' '}
          {s.status}
        </p>
        <p className="muted">
          Registration number: {s.registration_number || 'Not recorded'} • Location:{' '}
          {s.location || 'Not recorded'} • School Code: {s.code}
        </p>
        {actionError && (
          <p className="err" role="alert">
            {actionError}
          </p>
        )}
        {actionMessage && (
          <p className="muted" role="status">
            {actionMessage}
          </p>
        )}

        {/* PRICING FOR THIS SCHOOL */}
        <div className="card" style={{ background: 'var(--brand-25)' }}>
          <h3>Pricing for this school</h3>
          <p>
            Plan: <b>{s.plan}</b> • Per term
          </p>
          <p>Rate: KES {rate} per student (editable by Super Admin only)</p>
          <p>Minimum: KES {MINIMUM.toLocaleString()} fixed — cannot be changed</p>
          <p>
            Calculation: {learners.toLocaleString()} × {rate} = KES {calc.toLocaleString()}
          </p>
          <h3>Total to pay: {formatKES(total)} / term</h3>
          {usesMin ? (
            <p className="muted">
              Below minimum — school pays minimum KES {MINIMUM.toLocaleString()}.
            </p>
          ) : (
            <p className="muted">Above minimum — school pays calculation.</p>
          )}
        </div>

        <label>Plan</label>
        <select value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option>Standard</option>
          <option>Premium</option>
        </select>

        <div className="flex" style={{ marginTop: 12 }}>
          <button
            className="btn"
            onClick={async () => {
              await changePlan(s.id, plan).catch(() => {})
              setS({ ...s, plan })
              toast.success('Plan saved')
            }}
          >
            Save plan change
          </button>
          <button
            className="btn ghost"
            onClick={async () => {
              await toggleSchoolStatus(s.id).catch(() => {})
              setS({ ...s, status: s.status === 'Active' ? 'Suspended' : 'Active' })
            }}
          >
            {s.status === 'Active' ? 'Suspend' : 'Reactivate'}
          </button>
          <button
            className="btn ghost"
            onClick={async () => {
              setActionError('')
              setActionMessage('')
              try {
                const result = await resetAdminPassword(s.id)
                setActionMessage(result.message)
              } catch (error) {
                setActionError(error.message || 'Unable to resend the School Admin invitation.')
              }
            }}
          >
            Resend School Admin invitation
          </button>
        </div>

        <h3 style={{ marginTop: 16 }}>M-Pesa payments for this school</h3>
        {s.payments?.length ? (
          s.payments.map((p) => (
            <p key={p.code}>
              KES {p.amount?.toLocaleString()} — {p.code} — {p.date}
            </p>
          ))
        ) : (
          <p className="muted">No payments yet.</p>
        )}

        <p className="muted" style={{ marginTop: 12 }}>
          Next term due: {formatKES(total)} — Paybill 400200 • Account = {s.code}
        </p>
      </div>
    </div>
  )
}
