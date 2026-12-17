import { FaChalkboardTeacher } from 'react-icons/fa'
import { useState } from 'react'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

export default function TeacherTimetableView({ teacher = '', teachers = [], data = {} }) {
  const [selectedTeacher, setSelectedTeacher] = useState(teacher || teachers[0] || '')
  const timetable = typeof data === 'function' ? data(selectedTeacher) : data

  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>
          <FaChalkboardTeacher /> Teacher Timetable{selectedTeacher ? ` — ${selectedTeacher}` : ''}
        </h3>
        <label className="tt-view-select">
          Teacher
          <select
            className="tt-input"
            value={selectedTeacher}
            onChange={(event) => setSelectedTeacher(event.target.value)}
            disabled={!teachers.length}
          >
            {teachers.length ? (
              teachers.map((name) => <option key={name}>{name}</option>)
            ) : (
              <option value="">No teachers assigned</option>
            )}
          </select>
        </label>
      </div>
      <div className="tt-grid-wrap">
        <table className="tt-grid">
          <thead>
            <tr>
              <th>Day</th>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <th key={n}>L{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((d) => (
              <tr key={d}>
                <td className="tt-stream">{d}</td>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                  const key = `${d}-${n}`
                  const val = timetable[key] || 'Free'
                  return (
                    <td key={n} className="tt-cell">
                      {val}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tt-info">Free periods are gaps. No teacher gets 4 consecutive lessons.</p>
    </div>
  )
}
