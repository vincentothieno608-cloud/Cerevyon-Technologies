import { useState } from 'react'
import { FaUserPlus, FaCheck } from 'react-icons/fa'

const TEACHERS = []
const CLASSES = []
const SUBJECTS = []

export default function AllocationMatrix({ onSave }) {
  const [matrix, setMatrix] = useState({})
  const toggle = (t, c, s) => {
    const key = `${t}-${c}-${s}`
    setMatrix((prev) => ({ ...prev, [key]: !prev[key] }))
  }
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>
          <FaUserPlus /> Allocation Matrix — Teacher x Class x Subject
        </h3>
        <button className="tt-btn" onClick={() => onSave?.(matrix)}>
          Save Allocations
        </button>
      </div>
      <p>Click a cell to allocate. Team Teaching: tick two teachers for same class + subject.</p>
      <div className="tt-grid-wrap">
        <table className="tt-grid">
          <thead>
            <tr>
              <th>Teacher</th>
              <th>Class</th>
              {SUBJECTS.map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TEACHERS.map((t) =>
              CLASSES.map((c) => (
                <tr key={`${t.code}-${c}`}>
                  <td className="tt-stream">
                    {t.name} ({t.code})
                  </td>
                  <td className="tt-stream">{c}</td>
                  {SUBJECTS.map((s) => {
                    const key = `${t.code}-${c}-${s}`
                    const active = matrix[key]
                    return (
                      <td
                        key={s}
                        className={active ? 'tt-cell locked' : 'tt-cell'}
                        onClick={() => toggle(t.code, c, s)}
                      >
                        {active ? <FaCheck size={12} /> : ''}
                      </td>
                    )
                  })}
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
