import { useState } from 'react'
import { FaTimes } from 'react-icons/fa'
export default function CreateTimetableModal({ onClose, onCreate }) {
  const [title, setTitle] = useState('Term 1 - 2026 Master Timetable')
  const [days, setDays] = useState(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'])
  const toggle = (d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])
  return (
    <div className="tt-modal-back">
      <div className="tt-modal">
        <div className="tt-row-between">
          <h3>Create Timetable</h3>
          <button className="tt-link" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        <label>Timetable Title</label>
        <input className="tt-input" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label>Active Days</label>
        <div className="tt-checks">
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
            <label key={d}>
              <input type="checkbox" checked={days.includes(d)} onChange={() => toggle(d)} /> {d}
            </label>
          ))}
        </div>
        <div className="tt-row-between">
          <button className="tt-btn-light" onClick={onClose}>
            Cancel
          </button>
          <button
            className="tt-btn"
            onClick={() => onCreate({ title, days: days.join(', '), term: 'Term 1 - 2026' })}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  )
}
