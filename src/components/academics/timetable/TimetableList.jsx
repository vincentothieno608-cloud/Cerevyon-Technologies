import { FaPlus } from 'react-icons/fa'

export default function TimetableList({ list = [], onOpen, onDuplicate, onDelete, onCreate }) {
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h2>Timetables</h2>
        <button className="tt-btn" onClick={onCreate}>
          <FaPlus /> Create Timetable
        </button>
      </div>
      <div className="tt-table-wrap">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Term / Year</th>
              <th>Days Active</th>
              <th>Status</th>
              <th>Last Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td>{t.title}</td>
                <td>{t.term}</td>
                <td>{t.days}</td>
                <td>
                  <span className={`badge ${t.status}`}>{t.status}</span>
                </td>
                <td>{t.updated}</td>
                <td>
                  <div className="tt-row-actions">
                    <button className="tt-link" onClick={() => onOpen?.(t)}>
                      Open
                    </button>
                    <button className="tt-link" onClick={() => onDuplicate?.(t)}>
                      Duplicate
                    </button>
                    <button className="tt-link danger" onClick={() => onDelete?.(t)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
