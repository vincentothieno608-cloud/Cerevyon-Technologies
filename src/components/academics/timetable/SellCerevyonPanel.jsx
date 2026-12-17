import { useState } from 'react'
import { FaBullhorn, FaPlus, FaCheck } from 'react-icons/fa'

export default function SellCerevyonPanel() {
  const [schools, setSchools] = useState([])
  const [name, setName] = useState('')
  return (
    <div>
      <div className="tt-card">
        <h3>
          <FaBullhorn /> Sell Cerevyon — Pitch
        </h3>
        <p>
          <b>30 sec:</b> Cerevyon builds your CBE timetable in minutes, checks clashes, balances
          Brain Mix, and manages Staff Duties in one place — no re-typing.
        </p>
        <h4>Objections</h4>
        <p>
          <b>We already use another app</b> → Other apps are 8-4-4. Cerevyon is CBE-only + Staff
          Duties + Parent View, built for Grade 10-12.
        </p>
        <p>
          <b>Too expensive</b> → One timetable saves 3 days of manual work. One term pays for
          itself.
        </p>
        <p>
          <b>Teachers won't learn it</b> → Teacher types in plain words, AI builds it.
        </p>
        <p>
          <b>We will think about it</b> → Let's build your real Week 1 timetable today, free demo,
          you keep it.
        </p>
      </div>
      <div className="tt-card">
        <h3>Follow-up Tracker</h3>
        <table className="tt-table">
          <thead>
            <tr>
              <th>School</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Next Follow-up</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((s, i) => (
              <tr key={i}>
                <td>{s.name}</td>
                <td>{s.contact}</td>
                <td>{s.status}</td>
                <td>{s.next}</td>
                <td>
                  <button
                    className="tt-link"
                    onClick={() =>
                      setSchools(
                        schools.map((x, idx) => (idx === i ? { ...x, status: 'Closed' } : x)),
                      )
                    }
                  >
                    <FaCheck /> Mark Closed
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="tt-row-between">
          <input
            className="tt-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New school name"
          />
          <button
            className="tt-btn"
            onClick={() => {
              if (name)
                setSchools([
                  ...schools,
                  { name, contact: 'Principal', status: 'New Lead', next: 'Tomorrow' },
                ])
              setName('')
            }}
          >
            <FaPlus /> Add School
          </button>
        </div>
      </div>
    </div>
  )
}
