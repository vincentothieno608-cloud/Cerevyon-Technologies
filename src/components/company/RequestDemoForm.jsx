import React, { useState } from 'react'
import { createDemoRequest } from '../../services/companyService'
import { useToast } from '../../context/ToastContext'
export default function RequestDemoForm({ onCreated }) {
  const toast = useToast()
  const [f, setF] = useState({
    school: 'Riverside Senior School',
    county: 'Kisumu',
    contact: 'Mary Otieno',
    email: 'mary@school.ac.ke',
    msg: 'We want to see Cerevyon…',
  })
  const submit = async () => {
    if (!f.school || !f.county || !f.contact || !f.email) return
    await createDemoRequest(f).catch(() => {})
    onCreated?.()
    toast.success('Demo request added to queue')
  }
  return (
    <div className="card">
      <div className="row2">
        <div>
          <h3>Request a demo</h3>
          <label>School name</label>
          <input value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} />
          <label>County</label>
          <input value={f.county} onChange={(e) => setF({ ...f, county: e.target.value })} />
          <label>Contact name</label>
          <input value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} />
          <label>Contact email</label>
          <input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <label>Message</label>
          <textarea value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} />
          <button className="btn" style={{ marginTop: 10 }} onClick={submit}>
            Submit demo request
          </button>
        </div>
        <div>
          <h3>Live preview — public page</h3>
          <div className="card" style={{ background: 'var(--brand-25)' }}>
            <div className="logo">CEREVYON</div>
            <h3>{f.school}</h3>
            <p className="muted">{f.county} • Senior School</p>
            <p>{f.msg}</p>
            <p className="muted">
              Contact: {f.contact} — {f.email}
            </p>
            <button className="btn">Request a demo</button>
          </div>
        </div>
      </div>
    </div>
  )
}
