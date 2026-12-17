import { useState } from 'react'
import { FaBook, FaTrophy, FaChartBar, FaEye, FaArrowUp, FaArrowDown } from 'react-icons/fa'
import RubricBadge from './RubricBadge.jsx'

export default function SubjectAnalytics({ subjects }) {
  const [selected, setSelected] = useState('All')

  // Sample data - replaced by API in real app
  // Fixed CBE order: Rows 1-4 Core, Rows 5-7 Electives (STEM example)
  const sample = [
    {
      name: 'English',
      type: 'Core',
      meanScore: 65.2,
      meanAL: 5.9,
      ee: 18,
      me: 54,
      ae: 20,
      be: 8,
      topLearner: '',
      topRubric: 'EE2',
      trend: 'up',
      trendText: '+1.2%',
    },
    {
      name: 'Kiswahili',
      type: 'Core',
      meanScore: 74.1,
      meanAL: 6.8,
      ee: 32,
      me: 52,
      ae: 12,
      be: 4,
      topLearner: '',
      topRubric: 'EE2',
      trend: 'up',
      trendText: '+2.4%',
    },
    {
      name: 'Mathematics - Core',
      type: 'Core',
      meanScore: 70.5,
      meanAL: 6.5,
      ee: 28,
      me: 55,
      ae: 12,
      be: 5,
      topLearner: '',
      topRubric: 'EE1',
      trend: 'up',
      trendText: '+1.8%',
    },
    {
      name: 'Mathematics - Essential',
      type: 'Core',
      meanScore: 66.8,
      meanAL: 6.1,
      ee: 20,
      me: 58,
      ae: 16,
      be: 6,
      topLearner: '',
      topRubric: 'ME1',
      trend: 'down',
      trendText: '-0.6%',
    },
    {
      name: 'Community Service Learning (CSL)',
      type: 'Core',
      meanScore: 68.0,
      meanAL: 6.2,
      ee: 24,
      me: 58,
      ae: 14,
      be: 4,
      topLearner: '',
      topRubric: 'EE2',
      trend: 'up',
      trendText: '+3.1%',
    },
    {
      name: 'Biology',
      type: 'Elective - STEM',
      meanScore: 72.4,
      meanAL: 6.7,
      ee: 30,
      me: 54,
      ae: 12,
      be: 4,
      topLearner: '',
      topRubric: 'EE2',
      trend: 'up',
      trendText: '+2.0%',
    },
    {
      name: 'Chemistry',
      type: 'Elective - STEM',
      meanScore: 68.2,
      meanAL: 6.3,
      ee: 22,
      me: 56,
      ae: 16,
      be: 6,
      topLearner: '',
      topRubric: 'EE2',
      trend: 'down',
      trendText: '-1.1%',
    },
    {
      name: 'Physics',
      type: 'Elective - STEM',
      meanScore: 75.1,
      meanAL: 6.9,
      ee: 35,
      me: 52,
      ae: 10,
      be: 3,
      topLearner: '',
      topRubric: 'EE2',
      trend: 'up',
      trendText: '+2.8%',
    },
    {
      name: 'History',
      type: 'Elective - Social Sciences',
      meanScore: 67.5,
      meanAL: 6.2,
      ee: 21,
      me: 57,
      ae: 17,
      be: 5,
      topLearner: '',
      topRubric: 'ME1',
      trend: 'up',
      trendText: '+0.9%',
    },
    {
      name: 'Business Studies',
      type: 'Elective - Social Sciences',
      meanScore: 69.3,
      meanAL: 6.4,
      ee: 25,
      me: 56,
      ae: 14,
      be: 5,
      topLearner: 'Kevin Maina',
      topRubric: 'EE2',
      trend: 'up',
      trendText: '+1.5%',
    },
  ]

  const rows = subjects && subjects.length > 0 ? subjects : sample

  const filtered = selected === 'All' ? rows : rows.filter((s) => s.type === selected)

  // Best / Weakest subject by Mean Score
  const best = [...rows].sort((a, b) => b.meanScore - a.meanScore)[0]
  const weakest = [...rows].sort((a, b) => a.meanScore - b.meanScore)[0]

  return (
    <div className="card subject-analytics">
      <div className="card-header">
        <h3>
          <FaBook /> Subject Analytics
        </h3>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="subject-filter"
        >
          <option value="All">All Subjects</option>
          <option value="Core">Core Only (Rows 1-4)</option>
          <option value="Elective - STEM">Electives - STEM</option>
          <option value="Elective - Social Sciences">Electives - Social Sciences</option>
        </select>
      </div>

      <div className="subject-summary">
        <span>
          <FaTrophy /> Best: <b>{best.name}</b> {best.meanScore}% (AL {best.meanAL})
        </span>
        <span>
          Weakest: <b>{weakest.name}</b> {weakest.meanScore}% (AL {weakest.meanAL})
        </span>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Subject</th>
            <th>Type</th>
            <th>Mean Score</th>
            <th>Mean AL</th>
            <th>EE %</th>
            <th>ME %</th>
            <th>AE %</th>
            <th>BE %</th>
            <th>Top Learner</th>
            <th>Trend</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((s) => (
            <tr key={s.name}>
              <td>
                <b>{s.name}</b>
              </td>
              <td>
                <span className="type-tag">{s.type}</span>
              </td>
              <td>
                <b>{s.meanScore}%</b>
                <div className="mini-bar">
                  <div className="mini-fill" style={{ width: `${s.meanScore}%` }} />
                </div>
              </td>
              <td>{s.meanAL}</td>
              <td>{s.ee}%</td>
              <td>{s.me}%</td>
              <td>{s.ae}%</td>
              <td>{s.be}%</td>
              <td>
                {s.topLearner} <RubricBadge code={s.topRubric} />
              </td>
              <td>
                {s.trend === 'up' ? (
                  <span className="trend-up">
                    <FaArrowUp /> {s.trendText}
                  </span>
                ) : (
                  <span className="trend-down">
                    <FaArrowDown /> {s.trendText}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="subject-note">
        <FaEye /> Core = Rows 1-4 (English, Kiswahili/KSL, Maths, CSL). Electives = Rows 5-7 from
        learner&apos;s pathway.
      </p>

      <div className="subject-bars">
        <h4>
          <FaChartBar /> Mean Score by Subject
        </h4>
        {filtered.map((s) => (
          <div key={s.name} className="dist-row">
            <span>{s.name}</span>
            <div className="bar">
              <div className="fill fill-me" style={{ width: `${s.meanScore}%` }} />
            </div>
            <b>{s.meanScore}%</b>
          </div>
        ))}
      </div>
    </div>
  )
}
