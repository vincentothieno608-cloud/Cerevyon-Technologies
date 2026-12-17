import { FaTimes, FaExclamationTriangle } from 'react-icons/fa'

export default function UnplacedReportModal({ onClose, unplaced = [], clashes = [] }) {
  return (
    <div className="tt-modal-back">
      <div className="tt-modal" style={{ width: 520 }}>
        <div className="tt-row-between">
          <h3>
            <FaExclamationTriangle /> Conflict & Unplaced Report
          </h3>
          <button className="tt-link" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        <h4>Unplaced ({unplaced.length})</h4>
        {unplaced.length === 0 ? (
          <p className="tt-info">All lessons placed. No unplaced lessons.</p>
        ) : (
          unplaced.map((u, i) => (
            <p key={i}>
              <b>{u.subject}</b> for {u.class} could not be placed: {u.reason}
            </p>
          ))
        )}
        <h4>Clashes ({clashes.length})</h4>
        {clashes.length === 0 ? (
          <p className="tt-info">0 clashes. Timetable is clean.</p>
        ) : (
          clashes.map((c, i) => (
            <p key={i} style={{ color: 'var(--danger-accent)' }}>
              {c.message || c.type}
            </p>
          ))
        )}
        <button className="tt-btn" onClick={onClose}>
          Close Report
        </button>
      </div>
    </div>
  )
}
