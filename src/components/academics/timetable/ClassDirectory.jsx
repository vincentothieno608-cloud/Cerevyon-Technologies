import { FaUsers } from 'react-icons/fa'

const CLASSES = []

export default function ClassDirectory({ onSelect }) {
  return (
    <div className="tt-card">
      <h3>
        <FaUsers /> Class Directory — CBE Grade 10-12 Only
      </h3>
      <p>4 Core + 3 Electives + 3 Non-Examined = 40</p>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Stream</th>
            <th>Pathway</th>
            <th>Home Room</th>
            <th>Assigned / Total</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {CLASSES.map((c) => (
            <tr key={c.name}>
              <td>{c.name}</td>
              <td>{c.pathway}</td>
              <td>{c.room}</td>
              <td>
                {c.assigned} / {c.total}
              </td>
              <td>
                <span className={c.assigned === c.total ? 'badge Active' : 'badge Draft'}>
                  {c.assigned === c.total ? 'Balanced' : 'Under-allocated'}
                </span>
              </td>
              <td>
                <button className="tt-link" onClick={() => onSelect?.(c)}>
                  View Timetable
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
