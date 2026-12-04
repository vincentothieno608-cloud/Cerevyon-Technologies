// src/pages/academics/analytics/RankingsPage.jsx
// CEREVYON TECHNOLOGIES - Rankings Page
// FILE 16 in Analytics-Only list
// All Students / By Pathway / By Stream
// Icons: react-icons ONLY - no emojis
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTrophy, FaSearch, FaUsers, FaFilter } from 'react-icons/fa';
import RankingTable from '../../components/academics/analytics/RankingTable';
import { useAnalytics } from '../../context/academics/analytics/AnalyticsContext';
import { useSchool } from '../../context/academics/analytics/SchoolContext';
import { getRankings, getRankingsByPathway, getRankingsByStream } from '../../services/academics/analytics/rankingService';
// src/pages/academics/analytics/AnalyticsPage.jsx
// src/pages/academics/analytics/RankingsPage.jsx
// src/pages/academics/analytics/ResultEntryPage.jsx
import '../../../styles/analytics.css';

// All tab:
const ranked = await getRankings({ schoolId: currentSchool.id, academicYear, term, grade });

// STEM tab:
const byPathway = await getRankingsByPathway({ schoolId: currentSchool.id, academicYear, term, grade });
const stemRanked = byPathway['STEM']; // each has pathwayPosition

// Stream 10A tab:
const byStream = await getRankingsByStream({ schoolId: currentSchool.id, academicYear, term, grade });
const stream10A = byStream['10A']; // each has streamPosition

const PATHWAY_TABS = [
  { key: 'All', label: 'All Students' },
  { key: 'STEM', label: 'STEM' },
  { key: 'Social Sciences', label: 'Social Sciences' },
  { key: 'Arts & Sports Science', label: 'Arts & Sports Science' },
];

const STREAMS = ['All', '10A', '10B', '11A', '11B', '12A', '12B'];

export default function RankingsPage() {
  const navigate = useNavigate();
  const { currentSchool } = useSchool();
  const { filters, setFilters, setSelectedLearner } = useAnalytics();

  const [tab, setTab] = useState('All');
  const [streamFilter, setStreamFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Demo data - replace with File 24 rankingService.getRankings() when wired
  // total / mean are from Rows 1-7 examinable only. Mean AL = Total AL / 7.
  const learners = useMemo(() => ([
    { admNo: 'ADM001', name: 'Achieng Mary', pathway: 'STEM', stream: '10A', total: 557, mean: 79.6, meanAL: 2.1, totalAL: 15 },
    { admNo: 'ADM006', name: 'Mercy Wanjiku', pathway: 'Social Sciences', stream: '10A', total: 543, mean: 77.6, meanAL: 2.3, totalAL: 16 },
    { admNo: 'ADM004', name: 'Grace Muthoni', pathway: 'Arts & Sports Science', stream: '10A', total: 540, mean: 77.1, meanAL: 2.4, totalAL: 17 },
    { admNo: 'ADM008', name: 'Purity Akinyi', pathway: 'STEM', stream: '10A', total: 530, mean: 75.7, meanAL: 2.6, totalAL: 18 },
    { admNo: 'ADM003', name: 'Faith Njeri', pathway: 'Social Sciences', stream: '10A', total: 511, mean: 73.0, meanAL: 2.9, totalAL: 20 },
    { admNo: 'ADM007', name: 'Kevin Mwangi', pathway: 'Arts & Sports Science', stream: '10A', total: 506, mean: 72.3, meanAL: 3.0, totalAL: 21 },
    { admNo: 'ADM005', name: 'Daniel Otieno', pathway: 'STEM', stream: '10A', total: 486, mean: 69.4, meanAL: 3.4, totalAL: 24 },
    { admNo: 'ADM002', name: 'Brian Otieno', pathway: 'STEM', stream: '10A', total: 478, mean: 68.3, meanAL: 3.6, totalAL: 25 },
  ]), []);

  // Re-rank per view: Overall / Pathway / Stream positions are different
  const ranked = useMemo(() => {
    const q = search.toLowerCase().trim();

    let list = learners.filter((l) => {
      const matchesSearch = !q || l.name.toLowerCase().includes(q) || l.admNo.toLowerCase().includes(q);
      const matchesTab = tab === 'All' ? true : l.pathway === tab;
      const matchesStream = streamFilter === 'All' ? true : l.stream === streamFilter;
      const matchesGrade = !filters.grade ? true : true; // Grade filter lives in AnalyticsContext, stream holds grade+stream in demo
      return matchesSearch && matchesTab && matchesStream && matchesGrade;
    });

    // Sort by Total desc, then Mean AL asc (lower AL = better) as tie-break
    list = [...list].sort((a, b) => b.total - a.total || a.meanAL - b.meanAL);

    // Assign position in THIS view - handles ties (same total = same position)
    let lastTotal = null;
    let lastPosition = 0;
    return list.map((l, i) => {
      const position = l.total === lastTotal ? lastPosition : i + 1;
      lastTotal = l.total;
      lastPosition = position;
      return {
        ...l,
        position,
        positionLabel:
          tab === 'All' && streamFilter === 'All'
            ? `Overall ${position}`
            : tab !== 'All'
              ? `${tab} ${position}`
              : `Stream ${l.stream} ${position}`,
      };
    });
  }, [learners, tab, streamFilter, search, filters.grade]);

  const topLearner = ranked[0];

  const handleLearnerClick = (learner) => {
    setSelectedLearner(learner);
    navigate(`/analytics/report-card/${learner.admNo}`);
  };

  return (
    <div className="page rankings-page">
      <div className="page-header">
        <div className="header-left">
          <span className="header-icon"><FaTrophy /></span>
          <div>
            <h1>Rankings</h1>
            <p>
              {currentSchool?.name || 'Greenwood High School'} • Grade {filters.grade} • {filters.term}
              {tab !== 'All' ? ` • ${tab}` : ''}
              {streamFilter !== 'All' ? ` • Stream ${streamFilter}` : ''}
            </p>
          </div>
        </div>
        <div className="header-right">
          <span className="top-pill">
            <FaTrophy /> Top: {topLearner ? `${topLearner.name} (${topLearner.admNo}) — ${topLearner.mean}%` : '—'}
          </span>
        </div>
      </div>

      {/* TABS - Pathway */}
      <div className="tabs">
        {PATHWAY_TABS.map((t) => (
          <button
            key={t.key}
            className={`tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* FILTERS */}
      <div className="card rankings-filters">
        <span><FaFilter /> Filters</span>
        <label>Stream
          <select value={streamFilter} onChange={(e) => setStreamFilter(e.target.value)}>
            {STREAMS.map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Streams' : s}</option>
            ))}
          </select>
        </label>
        <label>Term
          <select value={filters.term} onChange={(e) => setFilters({ ...filters, term: e.target.value })}>
            <option>Term 1 2026</option><option>Term 2 2026</option><option>Term 3 2026</option>
          </select>
        </label>
        <div className="search-box">
          <FaSearch />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Name / Adm No..." />
        </div>
        <span><FaUsers /> {ranked.length} learners in this view</span>
      </div>

      {/* TABLE - File 5 */}
      <div className="card">
        <div className="card-header">
          <h3>
            {tab === 'All' ? 'All Students' : `${tab} Pathway`} Rankings
            {streamFilter !== 'All' ? ` — Stream ${streamFilter}` : ''}
          </h3>
          <span>Click a learner to open Report Card</span>
        </div>
        <RankingTable learners={ranked} onLearnerClick={handleLearnerClick} />
      </div>

      <p className="page-note">
        Position is calculated per view. Overall Position, Pathway Position and Stream Position are different.
        Ranking uses Total (Rows 1-7) desc, then Mean AL asc as tie-break. Non-Examined Areas (PE, ICT, Pastoral) do not count toward Total.
      </p>
    </div>
  );
}