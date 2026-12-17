import React, { useState } from 'react'
import Modal from './Modal'
export default function OnboardSchoolForm({ onClose, onCreate }) {
  const [f, setF] = useState({
    name: '',
    registrationNumber: '',
    schoolType: 'Secondary',
    county: '',
    location: '',
    plan: 'Standard',
    email: '',
    phone: '',
    admin: '',
    adminEmail: '',
    learners: '',
  })
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async () => {
    setErr('')
    if (
      !f.name.trim() ||
      !f.registrationNumber.trim() ||
      !f.schoolType ||
      !f.county.trim() ||
      !f.location.trim() ||
      !f.email.trim() ||
      !f.phone.trim() ||
      !f.admin.trim() ||
      !f.adminEmail.trim()
    ) {
      setErr('Complete all school contact details and the nominated School Admin name and email.')
      return
    }
    if (
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email) ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.adminEmail)
    ) {
      setErr('Enter valid school and School Admin email addresses.')
      return
    }
    if (f.phone.replace(/\D/g, '').length < 9) {
      setErr('Enter a valid school phone number.')
      return
    }
    setLoading(true)
    try {
      await onCreate({ ...f, learners: parseInt(f.learners || '0', 10) })
    } catch (error) {
      setErr(error.message || 'School creation or invitation failed.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <Modal onClose={onClose} title="Register a school">
      <p className="muted">
        CEREVYON will generate a unique School Code and email an invitation to the nominated School
        Admin.
      </p>
      <label>School name *</label>
      <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="row2">
        <div>
          <label>School registration number *</label>
          <input
            value={f.registrationNumber}
            onChange={(e) => setF({ ...f, registrationNumber: e.target.value })}
          />
        </div>
        <div>
          <label>School type *</label>
          <select value={f.schoolType} onChange={(e) => setF({ ...f, schoolType: e.target.value })}>
            <option>Primary</option>
            <option>Secondary</option>
            <option>Junior School</option>
            <option>Senior School</option>
            <option>Other</option>
          </select>
        </div>
      </div>
      <div className="row2">
        <div>
          <label>County *</label>
          <input value={f.county} onChange={(e) => setF({ ...f, county: e.target.value })} />
        </div>
        <div>
          <label>Physical location *</label>
          <input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        </div>
      </div>
      <div className="row2">
        <div>
          <label>Plan</label>
          <select value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>
            <option>Standard</option>
            <option>Premium</option>
          </select>
        </div>
        <div>
          <label>Estimated learners</label>
          <input
            type="number"
            value={f.learners}
            onChange={(e) => setF({ ...f, learners: e.target.value })}
          />
        </div>
      </div>
      <div className="row2">
        <div>
          <label>School email *</label>
          <input
            type="email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </div>
        <div>
          <label>School phone *</label>
          <input
            type="tel"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
          />
        </div>
      </div>
      <div className="row2">
        <div>
          <label>School Admin name *</label>
          <input value={f.admin} onChange={(e) => setF({ ...f, admin: e.target.value })} />
        </div>
        <div>
          <label>School Admin email *</label>
          <input
            type="email"
            value={f.adminEmail}
            onChange={(e) => setF({ ...f, adminEmail: e.target.value })}
          />
        </div>
      </div>
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}
      <button
        className="btn"
        style={{ width: '100%', marginTop: 12 }}
        onClick={submit}
        disabled={loading}
      >
        {loading ? 'Creating school and sending invitation...' : 'Create school and invite admin'}
      </button>
    </Modal>
  )
}
