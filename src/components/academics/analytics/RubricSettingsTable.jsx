// Default CBE Rubrics are LOCKED - admin cannot edit/delete them.
// Admin custom rubrics are separate - see CustomRubricForm.jsx (File 12)

import { FaLock, FaCheckCircle, FaInfoCircle } from 'react-icons/fa'

// DEFAULT CBE RUBRICS - DO NOT CHANGE - LOCKED
// Matches src/utils/cbe.js -> DEFAULT_RUBRICS
export const DEFAULT_RUBRICS = [
  {
    code: 'EE1',
    label: 'Exceeding Expectations 1',
    min: 90,
    max: 100,
    points: 8,
    al: 1,
    comment: 'Outstanding - Exceeding Expectations at the highest level',
  },
  {
    code: 'EE2',
    label: 'Exceeding Expectations 2',
    min: 75,
    max: 89,
    points: 7,
    al: 2,
    comment: 'Excellent - Exceeding Expectations',
  },
  {
    code: 'ME1',
    label: 'Meeting Expectations 1',
    min: 58,
    max: 74,
    points: 6,
    al: 3,
    comment: 'Very Good - Meeting Expectations at a high level',
  },
  {
    code: 'ME2',
    label: 'Meeting Expectations 2',
    min: 41,
    max: 57,
    points: 5,
    al: 4,
    comment: 'Good - Meeting Expectations',
  },
  {
    code: 'AE1',
    label: 'Approaching Expectations 1',
    min: 31,
    max: 40,
    points: 4,
    al: 5,
    comment: 'Fair - Approaching Expectations, needs support',
  },
  {
    code: 'AE2',
    label: 'Approaching Expectations 2',
    min: 21,
    max: 30,
    points: 3,
    al: 6,
    comment: 'Below Average - Approaching Expectations, needs much support',
  },
  {
    code: 'BE1',
    label: 'Below Expectations 1',
    min: 11,
    max: 20,
    points: 2,
    al: 7,
    comment: 'Weak - Below Expectations',
  },
  {
    code: 'BE2',
    label: 'Below Expectations 2',
    min: 0,
    max: 10,
    points: 1,
    al: 8,
    comment: 'Very Weak - Well Below Expectations',
  },
]

// Non-Examined Areas use only the 4-level rubric - also locked
export const DEFAULT_NON_EXAMINED_RUBRICS = [
  { code: 'EE', label: 'Exceeding Expectations', comment: 'Exceeds the expected standard' },
  { code: 'ME', label: 'Meeting Expectations', comment: 'Meets the expected standard' },
  { code: 'AE', label: 'Approaching Expectations', comment: 'Approaching the expected standard' },
  { code: 'BE', label: 'Below Expectations', comment: 'Below the expected standard' },
]

export default function RubricSettingsTable({
  rubrics = DEFAULT_RUBRICS,
  activeRubricSet = 'default', // 'default' | 'custom'
  onUseDefault,
  showNonExamined = true,
}) {
  const isDefaultActive = activeRubricSet === 'default'

  return (
    <div className="rubric-settings-table-block">
      <div className="rubric-table-header">
        <div>
          <h3>
            <FaLock /> Default CBE Rubrics — Locked
          </h3>
          <p>
            Official CBE grading scale. Cannot be edited or deleted. Admin custom rubrics, if set,
            apply <strong>below / above</strong> this default — they never replace it.
          </p>
        </div>
        <div className="rubric-table-actions">
          <span className={`status-pill ${isDefaultActive ? 'active' : ''}`}>
            {isDefaultActive ? (
              <>
                <FaCheckCircle /> Active — Default CBE
              </>
            ) : (
              'Default — Not Active (Custom in use)'
            )}
          </span>
          {!isDefaultActive && (
            <button className="btn-outline" type="button" onClick={onUseDefault}>
              Use Default CBE
            </button>
          )}
        </div>
      </div>

      <div className="table-wrap">
        <table className="rubric-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Rubric / Label</th>
              <th>Marks (%)</th>
              <th>Points</th>
              <th>AL</th>
              <th>Comment / Descriptor</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rubrics.map((r) => (
              <tr key={r.code}>
                <td>
                  <span className={`rubric-badge rubric-${r.code.toLowerCase()}`}>{r.code}</span>
                </td>
                <td className="left">{r.label}</td>
                <td>
                  {r.min} — {r.max}%
                </td>
                <td>
                  <strong>{r.points}</strong>
                </td>
                <td>{r.al}</td>
                <td className="left">{r.comment}</td>
                <td>
                  <span className="locked-pill">
                    <FaLock /> Locked
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="table-note">
        <FaInfoCircle /> How it is used: Marks (%) → Code → Points → AL. Mean Score = midpoint % of
        rubric. Mean AL = Total AL ÷ 7 (Rows 1-7 examinable only). Non-Examined Areas (PE, ICT,
        Pastoral) use EE / ME / AE / BE only — no points.
      </p>

      {showNonExamined && (
        <>
          <h4 className="sub-title">Non-Examined Areas — 4-Level Rubric (Locked)</h4>
          <div className="table-wrap">
            <table className="rubric-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Label</th>
                  <th>Applies To</th>
                  <th>Comment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {DEFAULT_NON_EXAMINED_RUBRICS.map((r) => (
                  <tr key={r.code}>
                    <td>
                      <span className={`rubric-badge rubric-${r.code.toLowerCase()}`}>
                        {r.code}
                      </span>
                    </td>
                    <td className="left">{r.label}</td>
                    <td>PE • ICT Skills • Pastoral</td>
                    <td className="left">{r.comment}</td>
                    <td>
                      <span className="locked-pill">
                        <FaLock /> Locked
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
