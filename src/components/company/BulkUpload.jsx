import React, { useState } from 'react'
import { FaCheckCircle, FaTimesCircle } from 'react-icons/fa'
export default function BulkUpload({ onCreated }) {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState([])
  const verify = () => {
    const lines = text.trim().split('\n').filter(Boolean)
    if (lines.length < 2) return
    setParsed(
      lines.slice(1).map((line) => {
        const [
          school_name,
          registration_number,
          school_type,
          county,
          location,
          school_email,
          school_phone,
          plan,
          admin_name,
          admin_email,
          learners,
        ] = line.split(',').map((s) => (s || '').trim())
        const reasons = []
        if (!school_name) reasons.push('missing name')
        if (!registration_number) reasons.push('missing registration number')
        if (!school_type) reasons.push('missing school type')
        if (!county) reasons.push('missing county')
        if (!location) reasons.push('missing location')
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(school_email)) reasons.push('invalid school email')
        if (school_phone.replace(/\D/g, '').length < 9) reasons.push('invalid school phone')
        if (!admin_name) reasons.push('missing School Admin name')
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(admin_email))
          reasons.push('invalid School Admin email')
        if (!['Standard', 'Premium'].includes(plan))
          reasons.push('plan must be Standard or Premium')
        return {
          name: school_name,
          registrationNumber: registration_number,
          schoolType: school_type,
          county,
          location,
          email: school_email,
          phone: school_phone,
          plan,
          admin: admin_name,
          adminEmail: admin_email,
          learners: parseInt(learners || '0', 10) || 0,
          ok: reasons.length === 0,
          reasons,
        }
      }),
    )
  }
  return (
    <div className="card">
      <h3>Bulk upload</h3>
      <p className="muted">
        Columns:
        school_name,registration_number,school_type,county,location,school_email,school_phone,plan,admin_name,admin_email,learners.
        Each school receives a unique School Code and an emailed admin invitation.
      </p>
      <textarea
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="school_name,registration_number,school_type,county,location,school_email,school_phone,plan,admin_name,admin_email,learners"
      />
      <div className="flex" style={{ marginTop: 10 }}>
        <button
          className="btn ghost"
          onClick={() =>
            setText(
              'school_name,registration_number,school_type,county,location,school_email,school_phone,plan,admin_name,admin_email,learners\nSunrise Senior School,EDU-001,Senior School,Kiambu,Thika,office@sunrise.ac.ke,0712345678,Standard,Grace Wanjiru,grace@sunrise.ac.ke,240\nValley View Senior School,EDU-002,Secondary,Machakos,Machakos Town,office@valley.ac.ke,0722345678,Premium,John Mutiso,john@valley.ac.ke,310\nBad School,,,,,,,,not-an-email,0',
            )
          }
        >
          Fill sample
        </button>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => {
            const f = e.target.files[0]
            if (!f) return
            const r = new FileReader()
            r.onload = () => setText(r.result)
            r.readAsText(f)
          }}
        />
        <button className="btn" onClick={verify}>
          Verify
        </button>
        <button
          className="btn"
          onClick={() => {
            const valid = parsed.filter((r) => r.ok).map(({ ok, reasons, ...school }) => school)
            if (valid.length) onCreated(valid)
          }}
        >
          Create valid schools and send invitations
        </button>
      </div>
      {parsed.map((r, i) => (
        <p key={i}>
          {r.ok ? (
            <FaCheckCircle style={{ color: 'var(--brand-600)' }} />
          ) : (
            <FaTimesCircle style={{ color: 'var(--danger-accent)' }} />
          )}{' '}
          {r.ok ? 'Ready' : 'Fix'} — {r.name || '(no name)'}{' '}
          {r.ok ? '' : `— ${r.reasons.join(', ')}`}
        </p>
      ))}
    </div>
  )
}
