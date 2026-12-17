import { useState } from 'react'
import { TIMETABLE_STREAMS } from './MasterGrid'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const LESSONS = [1, 2, 3, 4, 5, 6, 7, 8]

export default function ClassTimetableView({
  className = '',
  data = {},
  streams = TIMETABLE_STREAMS.map((stream) => stream.name),
  onCellClick,
}) {
  const [selectedClass, setSelectedClass] = useState(className)
  const timetable = typeof data === 'function' ? data(selectedClass) : data

  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>{selectedClass} — Weekly Timetable</h3>
        <label className="tt-view-select">
          Class / Stream
          <select
            className="tt-input"
            value={selectedClass}
            onChange={(event) => setSelectedClass(event.target.value)}
          >
            {streams.map((stream) => (
              <option key={stream}>{stream}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="tt-grid-wrap">
        <table className="tt-grid">
          <thead>
            <tr>
              <th>Day</th>
              {LESSONS.map((n) => (
                <th key={n}>L{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((d) => (
              <tr key={d}>
                <td className="tt-stream">{d}</td>
                {LESSONS.map((n) => {
                  const key = `${d}-${n}`
                  const val = timetable[key] || '—'
                  return (
                    <td
                      key={key}
                      className="tt-cell"
                      onClick={() => onCellClick?.(d, n, val)}
                      title={`Subject / Teacher / Room: ${val}`}
                    >
                      {val}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
