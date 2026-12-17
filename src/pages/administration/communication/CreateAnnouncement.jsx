import React, { useEffect, useState } from 'react'
import { getParents, getStaff } from '../../../services/administrationService'
import { createAnnouncement } from '../../../services/communicationService'
import { useToast } from '../../../context/ToastContext'
const CATS = [
  'General Notice',
  'School Events',
  'Academic Updates',
  'Meeting Notices',
  'Emergency Notices',
  'Other',
]
const AUDS = [
  'All Parents',
  'Parents of a Grade',
  'Parents of a Class',
  'Individual Parents',
  'All Teachers',
  'Selected Staff',
]
export default function CreateAnnouncement({ school, onCreated }) {
  const toast = useToast()
  const [form, setForm] = useState({
    title: '',
    message: '',
    category: 'General Notice',
    audience: 'All Parents',
    grade: '',
    class_id: '',
  })
  const [parents, setParents] = useState([])
  const [staff, setStaff] = useState([])
  useEffect(() => {
    getParents().then(setParents)
    getStaff().then(setStaff)
  }, [])
  const submit = async (e) => {
    e.preventDefault()
    let recipients = []
    if (form.audience === 'All Parents')
      recipients = parents.map((p) => ({ parent_id: p.id, phone: p.phone, name: p.full_name }))
    if (form.audience === 'All Teachers')
      recipients = staff
        .filter((s) => s.role === 'Teacher')
        .map((s) => ({ staff_id: s.id, phone: s.phone, name: s.full_name }))
    await createAnnouncement(form, recipients)
    toast.info('Announcement saved as Draft')
    onCreated?.()
  }
  return (
    <form
      className="modal"
      onSubmit={submit}
      style={{ position: 'static', transform: 'none', margin: '16px 0' }}
    >
      <h4>Create Announcement</h4>
      <input
        required
        placeholder="Title"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />
      <textarea
        required
        placeholder="Message"
        rows={4}
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
      />
      <select
        value={form.category}
        onChange={(e) => setForm({ ...form, category: e.target.value })}
      >
        {CATS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <select
        value={form.audience}
        onChange={(e) => setForm({ ...form, audience: e.target.value })}
      >
        {AUDS.map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
      <input
        placeholder="Grade (if Parents of a Grade)"
        value={form.grade}
        onChange={(e) => setForm({ ...form, grade: e.target.value })}
      />
      <button className="btn-primary" type="submit">
        Save Draft
      </button>
    </form>
  )
}
