import { useState } from 'react'
import { FaCalendarWeek, FaPlus, FaPrint } from 'react-icons/fa'
import { printPage } from '../../../utils/print'

const INITIAL = []

export default function WeekendTimetable() {
  const [rows, setRows] = useState(INITIAL)
  const [subject, setSubject] = useState('')
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>
          <FaCalendarWeek /> Weekend Timetable
        </h3>
        <button
          type="button"
          className="tt-btn-light no-print"
          onClick={() => printPage({ size: 'A4 landscape', margin: '10mm' })}
        >
          <FaPrint /> Print / Save PDF
        </button>
      </div>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Day</th>
            <th>Subject</th>
            <th>Class</th>
            <th>Teacher</th>
            <th>Time</th>
            <th>Room</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.day}</td>
              <td>{r.subject}</td>
              <td>{r.class}</td>
              <td>{r.teacher}</td>
              <td>{r.time}</td>
              <td>{r.room}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="tt-row-between no-print">
        <input
          className="tt-input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Weekend subject"
        />
        <button
          className="tt-btn"
          onClick={() => {
            if (subject)
              setRows([
                ...rows,
                { day: 'Saturday', subject, class: '', teacher: '', time: '', room: '' },
              ])
            setSubject('')
          }}
        >
          <FaPlus /> Add Weekend Subject
        </button>
      </div>
    </div>
  )
}
