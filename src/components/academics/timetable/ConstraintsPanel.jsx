import { useState } from 'react'
import { FaLock, FaExclamationTriangle } from 'react-icons/fa'

const RULES = [
  {
    key: 'lock',
    title: 'Lock Lessons',
    desc: 'Pin PE Fri Lesson 8, Pastoral Fri Lesson 1. Padlock on grid.',
  },
  {
    key: 'double',
    title: 'Double Lesson Integrity',
    desc: 'Double = 2 consecutive Normal slots, never across break / lunch.',
  },
  {
    key: 'noDup',
    title: 'No Same-Day Duplicate Single',
    desc: 'No HIS twice same day unless lessons > days.',
  },
  {
    key: 'morning',
    title: 'Heavy Subjects Morning Priority',
    desc: 'Maths / Sciences before Long Break / Lunch.',
  },
  {
    key: 'consecutive',
    title: 'Consecutive Limit per Teacher',
    desc: 'Max 2-3 back-to-back, then free period.',
  },
  {
    key: 'room',
    title: 'Shared Room Exclusivity',
    desc: 'Biology / Chemistry / Physics / Computer Lab = 1 class per slot.',
  },
]

export default function ConstraintsPanel({ onChange }) {
  const [on, setOn] = useState(Object.fromEntries(RULES.map((r) => [r.key, true])))
  const toggle = (k) => {
    const v = { ...on, [k]: !on[k] }
    setOn(v)
    onChange?.(v)
  }
  return (
    <div className="tt-card">
      <h3>
        <FaLock /> Constraints — CBE Rules
      </h3>
      {RULES.map((r) => (
        <div key={r.key} className="tt-rule">
          <div>
            <b>{r.title}</b>
            <p>{r.desc}</p>
          </div>
          <button
            className={on[r.key] ? 'tt-toggle on' : 'tt-toggle'}
            onClick={() => toggle(r.key)}
          >
            {on[r.key] ? 'ON' : 'OFF'}
          </button>
        </div>
      ))}
      <p className="tt-info">
        <FaExclamationTriangle /> If a rule blocks generation, the Unplaced Report will tell you
        which room / teacher is fully booked.
      </p>
    </div>
  )
}
