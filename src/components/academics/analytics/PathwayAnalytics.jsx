// src/components/academics/analytics/PathwayAnalytics.jsx
// CEREVYON TECHNOLOGIES - Pathway Analytics
// Icons: react-icons ONLY - no emojis
import { useState } from 'react';
import {
  FaRoute,
  FaFlask,
  FaGlobe,
  FaPalette,
  FaTrophy,
  FaUsers,
  FaChartBar,
  FaArrowUp,
  FaArrowDown,
} from 'react-icons/fa';

export default function PathwayAnalytics({ pathways }) {
  const [selected, setSelected] = useState('All'); // All | STEM | Social Sciences | Arts & Sports Science

  // Sample data - replaced by API in real app
  const sample = [
    {
      name: 'STEM',
      icon: 'flask',
      tracks: ['Pure Sciences', 'Applied Sciences', 'Technical Studies'],
      learners: 148,
      meanScore: 71.2,
      meanAL: 6.5,
      ee: 28,
      me: 54,
      ae: 13,
      be: 5,
      topLearner: 'Amina Wanjiru',
      topAdmNo: 'ECS/2026/001',
      topScore: '78.5%',
      trend: 'up',
      trendText: '+1.4% vs Term 1',
      bestTrack: 'Pure Sciences (73.1%)',
      weakestTrack: 'Technical Studies (68.4%)',
    },
    {
      name: 'Social Sciences',
      icon: 'globe',
      tracks: ['Languages & Literature', 'Humanities & Business Studies'],
      learners: 132,
      meanScore: 66.8,
      meanAL: 6.0,
      ee: 20,
      me: 58,
      ae: 16,
      be: 6,
      topLearner: 'Faith Njeri',
      topAdmNo: 'ECS/2026/003',
      topScore: '71.8%',
      trend: 'up',
      trendText: '+0.9% vs Term 1',
      bestTrack: 'Languages & Literature (68.2%)',
      weakestTrack: 'Humanities (65.1%)',
    },
    {
      name: 'Arts & Sports Science',
      icon: 'palette',
      tracks: ['Arts', 'Sports Science'],
      learners: 96,
      meanScore: 64.5,
      meanAL: 5.8,
      ee: 18,
      me: 55,
      ae: 19,
      be: 8,
      topLearner: 'Grace Muthoni',
      topAdmNo: 'ECS/2026/005',
      topScore: '66.9%',
      trend: 'down',
      trendText: '-0.8% vs Term 1',
      bestTrack: 'Arts (66.1%)',
      weakestTrack: 'Sports Science (62.8%)',
    },
  ];

  const rows = pathways && pathways.length > 0 ? pathways : sample;
  const filtered = selected === 'All' ? rows : rows.filter((p) => p.name === selected);

  const best = [...rows].sort((a, b) => b.meanScore - a.meanScore)[0];

  const getIcon = (icon) => {
    if (icon === 'flask') return <FaFlask />;
    if (icon === 'globe') return <FaGlobe />;
    return <FaPalette />;
  };

  return (
    <div className="card pathway-analytics">
      <div className="card-header">
        <h3>
          <FaRoute /> Pathway Analytics
        </h3>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="pathway-filter"
        >
          <option value="All">All Pathways</option>
          <option value="STEM">STEM</option>
          <option value="Social Sciences">Social Sciences</option>
          <option value="Arts & Sports Science">Arts & Sports Science</option>
        </select>
      </div>

      <p className="pathway-summary">
        <FaTrophy /> Leading Pathway: <b>{best.name}</b> — {best.meanScore}% (Mean AL{' '}
        {best.meanAL})
      </p>

      <div className="pathway-grid">
        {filtered.map((p) => (
          <div key={p.name} className="pathway-card">
            <div className="pathway-card-top">
              <span className="pathway-icon">{getIcon(p.icon)}</span>
              <div>
                <h4>{p.name}</h4>
                <small>
                  <FaUsers /> {p.learners} learners
                </small>
              </div>
              <span className={`trend-${p.trend}`}>
                {p.trend === 'up' ? <FaArrowUp /> : <FaArrowDown />} {p.trendText}
              </span>
            </div>

            <div className="pathway-scores">
              <div>
                <p>Mean Score</p>
                <h3>{p.meanScore}%</h3>
              </div>
              <div>
                <p>Mean AL</p>
                <h3>{p.meanAL}</h3>
              </div>
            </div>

            <div className="bar">
              <div className="fill fill-me" style={{ width: `${p.meanScore}%` }} />
            </div>

            <div className="pathway-dist">
              <span>EE {p.ee}%</span>
              <span>ME {p.me}%</span>
              <span>AE {p.ae}%</span>
              <span>BE {p.be}%</span>
            </div>

            <div className="pathway-tracks">
              <p>
                <b>Tracks:</b> {p.tracks.join(' • ')}
              </p>
              <p>
                <b>Best Track:</b> {p.bestTrack}
              </p>
              <p>
                <b>Needs Support:</b> {p.weakestTrack}
              </p>
            </div>

            <div className="pathway-top">
              <FaTrophy /> Top Learner: <b>{p.topLearner}</b> ({p.topAdmNo}) —{' '}
              {p.topScore}
            </div>
          </div>
        ))}
      </div>

      <div className="pathway-compare">
        <h4>
          <FaChartBar /> Pathway Comparison — Mean Score
        </h4>
        {rows.map((p) => (
          <div key={p.name} className="dist-row">
            <span>{p.name}</span>
            <div className="bar">
              <div className="fill fill-me" style={{ width: `${p.meanScore}%` }} />
            </div>
            <b>{p.meanScore}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}