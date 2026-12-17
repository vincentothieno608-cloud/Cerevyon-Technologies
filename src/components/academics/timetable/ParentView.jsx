import { useState } from 'react'
import { FaEye, FaPrint } from 'react-icons/fa'
import { printPage } from '../../../utils/print'

export default function ParentView() {
  const [adm, setAdm] = useState('')
  const [learner] = useState({ name: '', class: '' })
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>
          <FaEye /> Parent View — Read Only, No Edit Buttons
        </h3>
        <button
          type="button"
          className="tt-btn-light no-print"
          onClick={() => printPage({ size: 'A4 landscape', margin: '10mm' })}
        >
          <FaPrint /> Print / Save PDF
        </button>
      </div>
      <div className="no-print">
        <label>Admission Number</label>
        <input
          className="tt-input"
          value={adm}
          onChange={(e) => setAdm(e.target.value)}
          placeholder="Admission number"
        />
      </div>
      <p>
        <b>Learner:</b> {learner.name} • <b>Class:</b> {learner.class}
      </p>
      <table className="tt-table">
        <thead>
          <tr>
            <th>Day</th>
            <th>L1</th>
            <th>L2</th>
            <th>L3</th>
            <th>L4</th>
            <th>L5</th>
            <th>L6</th>
            <th>L7</th>
            <th>L8</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
      <p className="tt-info">
        Parents see only their child's class timetable. No teacher codes, no admin actions.
      </p>
    </div>
  )
}
