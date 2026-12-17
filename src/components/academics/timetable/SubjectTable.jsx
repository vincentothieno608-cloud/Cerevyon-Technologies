import { useState } from 'react'
import { FaEdit, FaPlus } from 'react-icons/fa'
import SubjectConfigModal from './SubjectConfigModal'

const INITIAL = []

export default function SubjectTable() {
  const [rows, setRows] = useState(INITIAL)
  const [editing, setEditing] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>Subjects</h3>
        <button className="tt-btn" onClick={() => setShowAdd(true)}>
          <FaPlus /> Add Subject
        </button>
      </div>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Subject Name</th>
            <th>Short Code</th>
            <th>Department</th>
            <th>Lessons / Week</th>
            <th>Double Lessons</th>
            <th>Room Requirement</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s, i) => (
            <tr key={s.code}>
              <td>{s.name}</td>
              <td>
                <b>{s.code}</b>
              </td>
              <td>{s.dept}</td>
              <td>{s.lessons}</td>
              <td>{s.doubles}</td>
              <td>{s.room}</td>
              <td>
                <button className="tt-link" onClick={() => setEditing(s)}>
                  <FaEdit /> Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && (
        <SubjectConfigModal
          subject={editing}
          onClose={() => setEditing(null)}
          onSave={(v) => setRows(rows.map((r) => (r.code === editing.code ? { ...r, ...v } : r)))}
        />
      )}
      {showAdd && (
        <SubjectConfigModal
          onClose={() => setShowAdd(false)}
          onSave={(v) => setRows([...rows, v])}
        />
      )}
    </div>
  )
}
