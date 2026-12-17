import { FaBrain, FaBalanceScale, FaUsers, FaDoorOpen } from 'react-icons/fa'

export default function BrainMixDashboard({ scores = {} }) {
  return (
    <div>
      <div className="tt-card">
        <h3>
          <FaBrain /> Brain Mix Score — Never 3 Hard in a Row
        </h3>
        <p>Pattern: Hard → Language → Technical → Light. Heavy subjects in morning.</p>
        {Object.entries(scores).map(([g, s]) => (
          <div key={g} className="tt-rule">
            <span>
              <b>{g}</b>
            </span>
            <span className="tt-bar">
              <i style={{ width: `${s}%` }} />
            </span>
            <b>{s} / 100</b>
          </div>
        ))}
      </div>
      <div className="tt-card">
        <h3>Timetable Health</h3>
        <div className="tt-rule">
          <span>
            <FaBalanceScale /> Teacher Fairness
          </span>
          <b>94%</b>
        </div>
        <div className="tt-rule">
          <span>
            <FaDoorOpen /> Room Utilisation
          </span>
          <b>82%</b>
        </div>
        <div className="tt-rule">
          <span>
            <FaUsers /> Kenya 40 Compliance
          </span>
          <b>100% • 40 / 40</b>
        </div>
      </div>
    </div>
  )
}
