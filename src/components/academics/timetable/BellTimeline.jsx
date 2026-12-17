import { FaBell } from 'react-icons/fa'

const SLOTS = []

export default function BellTimeline({ slots = SLOTS }) {
  return (
    <div className="tt-card">
      <h3>
        <FaBell /> Bell Timeline — 08:20 to 15:20 • 8 Lessons • 40 min
      </h3>
      <div className="tt-timeline">
        {slots.map(([s, e, label, type], i) => (
          <div
            key={i}
            className={type === 'lesson' ? 'tt-tl lesson' : 'tt-tl break'}
            title={`${s} - ${e} : ${label}`}
          >
            {type === 'lesson' ? 'L' : 'B'}
          </div>
        ))}
      </div>
      <div className="tt-timeline-labels">
        {slots.map(([s, e, label], i) => (
          <div key={i} className="tt-tl-label">
            <b>
              {s}-{e}
            </b>
            <br />
            {label}
          </div>
        ))}
      </div>
      <p className="tt-info">
        Break after every 2 lessons. No double across break / lunch. PE before break.
      </p>
    </div>
  )
}
