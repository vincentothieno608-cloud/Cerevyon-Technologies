import { FaClock, FaPlus } from 'react-icons/fa'
import { useState } from 'react'
import AddTimeSlotModal from './AddTimeSlotModal'

const INITIAL = []

export default function TimeSlotTable() {
  const [rows, setRows] = useState(INITIAL)
  const [show, setShow] = useState(false)
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>
          <FaClock /> Time Slots — Bell Schedule
        </h3>
        <button className="tt-btn" onClick={() => setShow(true)}>
          <FaPlus /> Add Time Slot
        </button>
      </div>
      <div className="tt-table-wrap">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Start</th>
              <th>End</th>
              <th>Slot Type</th>
              <th>Days</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.start}</td>
                <td>{r.end}</td>
                <td>{r.type}</td>
                <td>{r.days}</td>
                <td>
                  <button className="tt-link">Edit</button>{' '}
                  <button className="tt-link danger">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {show && (
        <AddTimeSlotModal
          onClose={() => setShow(false)}
          onAdd={(v) =>
            setRows([
              ...rows,
              {
                start: v.start_time,
                end: v.end_time,
                type: v.slot_type,
                days: v.applicable_days.join(', '),
              },
            ])
          }
        />
      )}
    </div>
  )
}
