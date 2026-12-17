import { FaStar, FaPlus } from 'react-icons/fa'

const DATA = []

export default function PrefectsDutyTable({ rows = DATA, onAdd }) {
  return (
    <div className="tt-card">
      <h3>
        <FaStar /> Prefects / Student Council Duty
      </h3>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Prefect</th>
            <th>Role</th>
            <th>Class</th>
            <th>Duty</th>
            <th>Day</th>
            <th>Time</th>
            <th>Supervising Teacher</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.name}</td>
              <td>{r.role}</td>
              <td>{r.class}</td>
              <td>{r.duty}</td>
              <td>{r.day}</td>
              <td>{r.time}</td>
              <td>{r.supervisor}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="tt-btn no-print" onClick={onAdd}>
        <FaPlus /> Add Prefect Duty
      </button>
    </div>
  )
}
