import { FaChalkboardTeacher, FaPlus, FaExclamationTriangle } from 'react-icons/fa'

const DATA = []

export default function TeachersDutyTable({ rows = DATA, onAdd }) {
  return (
    <div className="tt-card">
      <h3>
        <FaChalkboardTeacher /> Teachers Duty
      </h3>
      <p className="tt-info">
        <FaExclamationTriangle /> Clash check: If duty overlaps lesson, red warning + suggest
        another teacher.
      </p>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Teacher</th>
            <th>Duty</th>
            <th>Day</th>
            <th>Time</th>
            <th>Location</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                {r.name} ({r.code})
              </td>
              <td>{r.duty}</td>
              <td>{r.day}</td>
              <td>{r.time}</td>
              <td>{r.location}</td>
              <td>
                <span className={r.status === 'Done' ? 'badge Active' : 'badge Draft'}>
                  {r.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="tt-btn no-print" onClick={onAdd}>
        <FaPlus /> Add Duty
      </button>
    </div>
  )
}
