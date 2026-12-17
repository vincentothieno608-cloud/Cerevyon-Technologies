import { useState } from 'react'
import { FaUserClock } from 'react-icons/fa'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const LESSONS = [1, 2, 3, 4, 5, 6, 7, 8]

export default function TeacherAvailabilityGrid({ teacher = '', onChange }) {
  const [off, setOff] = useState({})
  const toggle = (d, n) => {
    const key = `${d}-${n}`
    const v = { ...off, [key]: !off[key] }
    setOff(v)
    onChange?.(v)
  }
  return (
    <div className="tt-card">
      <h3>
        <FaUserClock /> Unavailable Slots — {teacher}
      </h3>
      <p>
        Click a lesson to mark unavailable. Red = unavailable. Teacher will never be placed there.
      </p>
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
                  return (
                    <td
                      key={key}
                      className={off[key] ? 'tt-cell locked' : 'tt-cell'}
                      onClick={() => toggle(d, n)}
                    >
                      {off[key] ? 'OFF' : 'Free'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label>Max Lessons per Day</label>
      <input className="tt-input" type="number" defaultValue={5} />
      <label>Max Consecutive</label>
      <input className="tt-input" type="number" defaultValue={3} />
    </div>
  )
}
