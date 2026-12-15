// src/components/academics/analytics/RankingTable.jsx
// CEREVYON TECHNOLOGIES - Ranking Table
// Icons: react-icons ONLY - no emojis
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaTrophy,
  FaSearch,
  FaFilter,
  FaEye,
  FaMedal,
  FaArrowUp,
  FaArrowDown,
  FaUsers,
} from 'react-icons/fa';

export default function RankingTable({ learners, title = 'Rankings', onLearnerClick }) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all'); // all | pathway | stream
  const [pathwayFilter, setPathwayFilter] = useState('All');
  const [streamFilter, setStreamFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');

  // Fallback sample data - for preview when no props passed
  const sample = [];

  const rows = Array.isArray(learners) ? learners : sample;
  const getPosition = (learner, type) => learner[type] ?? learner.position ?? 0;

  // --- Filtering ---
  const filtered = rows.filter((l) => {
    const q = search.toLowerCase();
    const matchSearch =
      l.name.toLowerCase().includes(q) || l.admNo.toLowerCase().includes(q);
    const matchPathway = pathwayFilter === 'All' || l.pathway === pathwayFilter;
    const matchStream = streamFilter === 'All' || l.stream === streamFilter;
    const matchGrade = gradeFilter === 'All' || String(l.grade) === String(gradeFilter);
    return matchSearch && matchPathway && matchStream && matchGrade;
  });

  // --- Sorting by tab ---
  const sorted = [...filtered].sort((a, b) => {
    if (tab === 'pathway') return getPosition(a, 'pathwayPosition') - getPosition(b, 'pathwayPosition');
    if (tab === 'stream') return getPosition(a, 'streamPosition') - getPosition(b, 'streamPosition');
    return getPosition(a, 'overallPosition') - getPosition(b, 'overallPosition');
  });

  // Top 5 / Bottom 5 for highlight
  const top5 = sorted.slice(0, 5).map((l) => l.admNo);
  const bottom5 = sorted.slice(-5).map((l) => l.admNo);
  const learnerAction = (learner, label, className) => (
    onLearnerClick
      ? <button className={className || 'ranking-learner-link'} type="button" onClick={() => onLearnerClick(learner)}>{label}</button>
      : <Link className={className} to={`/report-card/${encodeURIComponent(learner.admNo)}`}>{label}</Link>
  );

  return (
    <div className="ranking-card">
      {/* Header */}
      <div className="ranking-header">
        <h3>
          <FaTrophy /> {title}
        </h3>
        <span className="ranking-count">
          <FaUsers /> {sorted.length} learners
        </span>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={tab === 'all' ? 'active' : ''}
          onClick={() => setTab('all')}
        >
          All Students
        </button>
        <button
          className={tab === 'pathway' ? 'active' : ''}
          onClick={() => setTab('pathway')}
        >
          By Pathway
        </button>
        <button
          className={tab === 'stream' ? 'active' : ''}
          onClick={() => setTab('stream')}
        >
          By Stream
        </button>
      </div>

      {/* Search + Filters */}
      <div className="ranking-filters">
        <div className="search-box">
          <FaSearch />
          <input
            placeholder="Search by admission number or name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-box">
          <FaFilter />
          <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)}>
            <option value="All">All Grades</option>
            <option value="10">Grade 10</option>
            <option value="11">Grade 11</option>
            <option value="12">Grade 12</option>
          </select>
          <select value={pathwayFilter} onChange={(e) => setPathwayFilter(e.target.value)}>
            <option value="All">All Pathways</option>
            <option value="STEM">STEM</option>
            <option value="Social Sciences">Social Sciences</option>
            <option value="Arts & Sports Science">Arts & Sports Science</option>
          </select>
          <select value={streamFilter} onChange={(e) => setStreamFilter(e.target.value)}>
            <option value="All">All Streams</option>
            <option value="10A">10A</option>
            <option value="10B">10B</option>
            <option value="11A">11A</option>
            <option value="12A">12A</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table ranking-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Adm No</th>
              <th>Name</th>
              <th>Pathway</th>
              <th>Stream</th>
              <th>Total /56</th>
              <th>Mean Score</th>
              <th>Mean AL</th>
              <th>Level</th>
              <th>Overall</th>
              <th>Stream</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((l) => {
              const isTop = top5.includes(l.admNo);
              const isBottom = bottom5.includes(l.admNo) && sorted.length > 5;
              const overallPosition = getPosition(
                l,
                tab === 'pathway' ? 'pathwayPosition' : tab === 'stream' ? 'streamPosition' : 'overallPosition',
              );
              const streamPosition = getPosition(l, 'streamPosition');
              const level = l.level || '—';
              return (
                <tr
                  key={l.admNo}
                  className={isTop ? 'row-top' : isBottom ? 'row-bottom' : ''}
                >
                  <td>
                    {overallPosition <= 3 ? (
                      <span className="medal">
                        <FaMedal /> {overallPosition}
                      </span>
                    ) : (
                      overallPosition
                    )}
                  </td>
                  <td>
                    {learnerAction(l, l.admNo)}
                  </td>
                  <td>
                    {learnerAction(l, l.name)}
                    {isTop && (
                      <span className="tag-top">
                        <FaArrowUp /> Top 5
                      </span>
                    )}
                    {isBottom && (
                      <span className="tag-bottom">
                        <FaArrowDown /> Support
                      </span>
                    )}
                  </td>
                  <td>{l.pathway}</td>
                  <td>{l.stream}</td>
                  <td>
                    <b>{l.totalPoints ?? l.total}</b>/56
                  </td>
                  <td>{l.meanScore ?? l.mean}%</td>
                  <td>{l.meanAL}</td>
                  <td>
                    <span className={`badge badge-${level.slice(0, 2)}`}>
                      {level}
                    </span>
                  </td>
                  <td>
                    {overallPosition}/120
                  </td>
                  <td>
                    {streamPosition}/35
                  </td>
                  <td>
                    {learnerAction(l, <><FaEye /> Report Card</>, 'btn-small')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sorted.length === 0 && (
        <p className="empty">No learners found. Try a different search or filter.</p>
      )}

      <p className="ranking-note">
        Click Adm No, Name, or Report Card to open that learner&apos;s A4 Report Card.
      </p>
    </div>
  );
}