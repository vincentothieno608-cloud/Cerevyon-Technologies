import { FaChalkboardTeacher } from 'react-icons/fa'

export default function TeacherTable({ rows = [], staffDirectory = [], onLink, linkingId }) {
  return (
    <div className="tt-card">
      <h3>
        <FaChalkboardTeacher /> Teachers
      </h3>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Teacher Name</th>
            <th>Code</th>
            <th>Subjects</th>
            <th>Linked account</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const availableStaff = staffDirectory.filter(
              (staff) =>
                staff.id === r.staff_id ||
                !rows.some((other) => other.id !== r.id && other.staff_id === staff.id),
            )
            return (
              <tr key={r.id}>
                <td>{r.full_name || r.name}</td>
                <td>
                  <b>{r.code}</b>
                </td>
                <td>{Array.isArray(r.subjects) ? r.subjects.join(', ') : r.subjects || ''}</td>
                <td>
                  <select
                    id={`teacher-account-${r.id}`}
                    aria-label={`Account for ${r.full_name || r.name}`}
                    className="tt-input"
                    value={r.staff_id || ''}
                    disabled={!staffDirectory.length || linkingId === r.id}
                    onChange={(event) => onLink?.(r, event.target.value || null)}
                  >
                    <option value="">Not linked</option>
                    {availableStaff.map((staff) => (
                      <option key={staff.id} value={staff.id}>
                        {staff.full_name}
                        {staff.email ? ` (${staff.email})` : ''}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {!rows.length && (
        <p className="tt-info">No timetable teachers are configured for this school yet.</p>
      )}
    </div>
  )
}
