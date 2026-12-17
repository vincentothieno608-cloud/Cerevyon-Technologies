import React, { useState } from 'react'
import Modal from './Modal'
const DESC = {
  Support: 'Support — handles tickets and helps schools.',
  Technical: 'Technical — manages flags, system and integrations.',
  Finance: 'Finance — manages plans, billing and M-Pesa.',
  'Super Admin': 'Super Admin — full access to everything.',
}
export default function InviteStaffForm({ onClose, onInvite }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Support')
  const [err, setErr] = useState('')
  const submit = () => {
    if (!name || !email) {
      setErr('Name and work email are required.')
      return
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setErr('Enter a valid email.')
      return
    }
    onInvite({ name, email, role })
  }
  return (
    <Modal onClose={onClose} title="Invite staff">
      <label>Full name</label>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <label>Work email</label>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      <label>Role</label>
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        <option>Support</option>
        <option>Technical</option>
        <option>Finance</option>
        <option>Super Admin</option>
      </select>
      <p className="muted">{DESC[role]}</p>
      {err && <p className="err">{err}</p>}
      <button className="btn" style={{ width: '100%', marginTop: 10 }} onClick={submit}>
        Send invite
      </button>
    </Modal>
  )
}
