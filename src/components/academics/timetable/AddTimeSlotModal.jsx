import { useState } from 'react'
import { FaTimes, FaPlus } from 'react-icons/fa'

export default function AddTimeSlotModal({ onClose, onAdd }) {
  const [start, setStart] = useState('08:20')
  const [end, setEnd] = useState('09:00')
  const [type, setType] = useState('Normal Lesson')
  const [days, setDays] = useState(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'])
  const toggle = (d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])
  return (
    <div className="tt-modal-back">
      <div className="tt-modal">
        <div className="tt-row-between">
          <h3>Add Time Slot</h3>
          <button className="tt-link" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        <label>Start Time</label>
        <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        <label>End Time</label>
        <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        <label>Slot Type</label>
        <select className="tt-input" value={type} onChange={(e) => setType(e.target.value)}>
          <option>Normal Lesson</option>
          <option>Short Break</option>
          <option>Long Break</option>
          <option>Lunch Break</option>
          <option>Games / Clubs / Assembly / Prep</option>
        </select>
        <label>Applicable Days</label>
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
            onClick={() => {
              onAdd?.({ start_time: start, end_time: end, slot_type: type, applicable_days: days })
              onClose()
            }}
          >
            <FaPlus /> Add Slot
          </button>
        </div>
      </div>
    </div>
  )
}
