import { useState } from 'react'
import { FaLayerGroup, FaPlus } from 'react-icons/fa'

const PRESETS = [
  {
    name: 'CRE + IRE + HRE',
    subjects: ['CRE', 'IRE', 'HRE'],
    scope: 'Across Streams',
    grade: 'Grade 10',
  },
  {
    name: 'History + Geography',
    subjects: ['HIS', 'GEO'],
    scope: 'Across Streams',
    grade: 'Grade 10',
  },
  {
    name: 'AGR + BUS + CSC + FRE + Home Science',
    subjects: ['AGR', 'BUS', 'CSC', 'FRE', 'HOM'],
    scope: 'Across Streams',
    grade: 'Grade 11',
  },
]

export default function CombinedBlockTool({ onCreate }) {
  const [name, setName] = useState('')
  const [subjects, setSubjects] = useState('')
  const [scope, setScope] = useState('Across Streams')
  return (
    <div className="tt-card">
      <h3>
        <FaLayerGroup /> Combined Learning Blocks — Same Time, Different Streams
      </h3>
      {PRESETS.map((p) => (
        <div key={p.name} className="tt-rule">
          <div>
            <b>{p.name}</b>
            <p>
              {p.scope} • {p.grade} • {p.subjects.join(' + ')}
            </p>
          </div>
          <span className="badge Active">Active</span>
        </div>
      ))}
      <label>New Block Name</label>
      <input
        className="tt-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Grade 12 Humanities Block"
      />
      <label>Subject Codes (comma separated)</label>
      <input
        className="tt-input"
        value={subjects}
        onChange={(e) => setSubjects(e.target.value)}
        placeholder="HIS, GEO"
      />
      <label>Scope</label>
      <select className="tt-input" value={scope} onChange={(e) => setScope(e.target.value)}>
        <option>Single Stream</option>
        <option>Across Streams</option>
      </select>
      <button
        className="tt-btn"
        onClick={() => {
          onCreate?.({ name, subjects: subjects.split(',').map((s) => s.trim()), scope })
          setName('')
          setSubjects('')
        }}
      >
        <FaPlus /> Create Combined Block
      </button>
    </div>
  )
}
