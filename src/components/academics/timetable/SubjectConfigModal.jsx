import { useState } from 'react'
import { FaTimes, FaSave } from 'react-icons/fa'

export default function SubjectConfigModal({ subject, onClose, onSave }) {
  const [name, setName] = useState(subject?.name || '')
  const [code, setCode] = useState(subject?.code || '')
  const [dept, setDept] = useState(subject?.dept || 'Sciences')
  const [lessons, setLessons] = useState(subject?.lessons || 3)
  const [doubles, setDoubles] = useState(subject?.doubles || 0)
  const [room, setRoom] = useState(subject?.room || 'Room 4')
  return (
    <div className="tt-modal-back">
      <div className="tt-modal">
        <div className="tt-row-between">
          <h3>{subject ? 'Edit Subject' : 'Add Subject'}</h3>
          <button className="tt-link" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        <label>Subject Name</label>
        <input className="tt-input" value={name} onChange={(e) => setName(e.target.value)} />
        <label>Short Code</label>
        <input
          className="tt-input"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="MAT"
        />
        <label>Department</label>
        <select className="tt-input" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option>Sciences</option>
          <option>Languages</option>
          <option>Humanities</option>
          <option>Technical</option>
          <option>Core</option>
          <option>Non-Examined</option>
        </select>
        <label>Lessons / Week</label>
        <input
          className="tt-input"
          type="number"
          value={lessons}
          onChange={(e) => setLessons(Number(e.target.value))}
        />
        <label>Double Lessons</label>
        <input
          className="tt-input"
          type="number"
          value={doubles}
          onChange={(e) => setDoubles(Number(e.target.value))}
        />
        <label>Room Requirement</label>
        <input className="tt-input" value={room} onChange={(e) => setRoom(e.target.value)} />
        <div className="tt-row-between">
          <button className="tt-btn-light" onClick={onClose}>
            Cancel
          </button>
          <button
            className="tt-btn"
            onClick={() => {
              onSave?.({ name, code, dept, lessons, doubles, room })
              onClose()
            }}
          >
            <FaSave /> Save
          </button>
        </div>
      </div>
    </div>
  )
}
