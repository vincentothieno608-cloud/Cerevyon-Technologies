import React, { useState } from 'react'
import { updateSettings } from '../../../services/administrationService'
import AdministratorSuccession from './AdministratorSuccession'
import { useToast } from '../../../context/ToastContext'
const ROLES = [
  { role: 'Major Admin', can: 'Everything — School, Settings, Roles, All Records' },
  { role: 'Principal', can: 'Manage records, approve, view all' },
  { role: 'Deputy', can: 'Manage records, assignments' },
  { role: 'Bursar', can: 'View records (Finance is separate pillar)' },
  { role: 'Teacher', can: 'Enter marks, view own classes' },
  { role: 'Librarian', can: 'Library only' },
]
export default function Settings({ school }) {
  const toast = useToast()
  const s = school?.school_settings?.[0] || {}
  const [form, setForm] = useState({
    term: s.term || 'Term 2',
    academic_year: s.academic_year || '2026',
    grading_system: s.grading_system || 'CBE',
    rubric_enabled: s.rubric_enabled ?? true,
  })
  if (school?.role !== 'Major Admin')
    return <div className="admin-error">Only Major Admin can edit Settings.</div>
  const save = async (e) => {
    e.preventDefault()
    await updateSettings(school.id, form)
    toast.success('Settings saved')
  }
  return (
    <div>
      <form className="modal" onSubmit={save} style={{ position: 'static', transform: 'none' }}>
        <h3>Settings — Major Admin Only</h3>
        <label>Term</label>
        <select value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
          <option>Term 1</option>
          <option>Term 2</option>
          <option>Term 3</option>
        </select>
        <label>Academic Year</label>
        <input
          value={form.academic_year}
          onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
        />
        <label>Grading System</label>
        <select
          value={form.grading_system}
          onChange={(e) => setForm({ ...form, grading_system: e.target.value })}
        >
          <option value="CBE">CBE Levels EE / ME / AE / BE</option>
          <option value="PERCENTAGE">Percentage</option>
        </select>
        <label>
          <input
            type="checkbox"
            checked={form.rubric_enabled}
            onChange={(e) => setForm({ ...form, rubric_enabled: e.target.checked })}
          />{' '}
          Rubric Enabled
        </label>
        <button className="btn-primary" type="submit">
          Save Settings
        </button>
      </form>
      <AdministratorSuccession school={school} />
      <h3>Roles — What each role can do</h3>
      <ul>
        {ROLES.map((r) => (
          <li key={r.role}>
            <strong>{r.role}:</strong> {r.can}
          </li>
        ))}
      </ul>
      <p className="hint">
        Administrator transfers require approval from the invited teacher and recent password
        confirmation.
      </p>
    </div>
  )
}
