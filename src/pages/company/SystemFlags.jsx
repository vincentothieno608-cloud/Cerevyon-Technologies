import React, { useEffect, useState } from 'react'
import { FaCircle } from 'react-icons/fa'
import { getSystemFlags, getSystemStatus, setSystemFlag } from '../../services/companyService'
import { useToast } from '../../context/ToastContext'
export default function SystemFlags() {
  const toast = useToast()
  const [flags, setFlags] = useState([
    { k: 'Communication module', on: true },
    { k: 'Academics analytics (CBE)', on: true },
    { k: 'Timetable (beta)', on: true },
    { k: 'WhatsApp Business API', on: false },
  ])
  const [status, setStatus] = useState({
    web: 'Operational',
    db: 'Operational',
    storage: 'Operational',
  })
  useEffect(() => {
    getSystemFlags()
      .then((rows) => {
        if (rows?.length) setFlags(rows.map((x) => ({ k: x.key || x.k, on: x.enabled ?? x.on })))
      })
      .catch(() => {})
    getSystemStatus()
      .then(setStatus)
      .catch(() => {})
  }, [])
  const toggle = async (i) => {
    const next = !flags[i].on
    setFlags((prev) => prev.map((x, xi) => (xi === i ? { ...x, on: next } : x)))
    try {
      await setSystemFlag(flags[i].k, next)
    } catch (e) {
      setFlags((prev) => prev.map((x, xi) => (xi === i ? { ...x, on: !next } : x)))
      toast.error(e.message || 'Could not update flag')
    }
  }
  return (
    <div>
      <h2>System & Flags</h2>
      <div className="card">
        {flags.map((f, i) => (
          <div
            key={f.k}
            className="flex-between"
            style={{ padding: '12px 0', borderBottom: '1px solid var(--brand-25)' }}
          >
            <span>{f.k}</span>
            <button
              type="button"
              aria-label={`Toggle ${f.k}`}
              className={`btn ghost small`}
              onClick={() => toggle(i)}
            >
              {f.on ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>Status panel</h3>
        <p>
          <FaCircle size={8} style={{ color: 'var(--brand-500)', marginRight: 6 }} /> Web app —{' '}
          {status.web || 'Operational'}
        </p>
        <p>
          <FaCircle size={8} style={{ color: 'var(--brand-500)', marginRight: 6 }} /> Database —{' '}
          {status.db || 'Operational'}
        </p>
        <p>
          <FaCircle size={8} style={{ color: 'var(--brand-500)', marginRight: 6 }} /> File storage —{' '}
          {status.storage || 'Operational'}
        </p>
      </div>
    </div>
  )
}
