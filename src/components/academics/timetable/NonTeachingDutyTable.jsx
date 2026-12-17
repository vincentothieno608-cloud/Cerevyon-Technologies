import { FaBroom, FaPlus } from 'react-icons/fa'

const DATA = []

export default function NonTeachingDutyTable({ rows = DATA, onAdd }) {
  return (
    <div className="tt-card">
      <h3>
        <FaBroom /> Non-Teaching Staff Duty
      </h3>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Staff Name</th>
            <th>Role</th>
            <th>Duty</th>
            <th>Day</th>
            <th>Shift</th>
            <th>Location</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.name}</td>
              <td>{r.role}</td>
              <td>{r.duty}</td>
              <td>{r.day}</td>
              <td>{r.shift}</td>
              <td>{r.location}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="tt-btn no-print" onClick={onAdd}>
        <FaPlus /> Add Non-Teaching Duty
      </button>
    </div>
  )
}
