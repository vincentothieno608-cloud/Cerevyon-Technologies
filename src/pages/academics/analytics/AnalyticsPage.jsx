import { useMemo, useState } from 'react';
import {
  FaChartLine, FaCog, FaFileAlt, FaFilter, FaPen, FaPrint, FaTrophy, FaUsers,
} from 'react-icons/fa';
import AnalyticsPolygon from '../../../components/academics/analytics/AnalyticsPolygon';
import GapAnalysisBox from '../../../components/academics/analytics/GapAnalysisBox';
import RankingTable from '../../../components/academics/analytics/RankingTable';
import ReportCard from '../../../components/academics/analytics/ReportCard';
import ResultEntryForm from '../../../components/academics/analytics/ResultEntryForm';
import { useAnalytics } from '../../../context/academics/analytics/AnalyticsContext';
import { useSchool } from '../../../context/academics/analytics/SchoolContext';
import RubricSettingsPage from './RubricSettingsPage';
import '../../../styles/analytics.css';
import '../../../styles/report-card.css';

const SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', icon: FaChartLine },
  { id: 'results', label: 'Result Entry', icon: FaPen },
  { id: 'rankings', label: 'Rankings', icon: FaTrophy },
  { id: 'report', label: 'Report Card', icon: FaFileAlt },
  { id: 'rubrics', label: 'Rubric Settings', icon: FaCog },
];

const PATHWAY_ELECTIVES = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
};

const RUBRIC_BANDS = [
  { min: 90, code: 'EE1', points: 8, al: 1 },
  { min: 75, code: 'EE2', points: 7, al: 2 },
  { min: 58, code: 'ME1', points: 6, al: 3 },
  { min: 41, code: 'ME2', points: 5, al: 4 },
  { min: 31, code: 'AE1', points: 4, al: 5 },
  { min: 21, code: 'AE2', points: 3, al: 6 },
  { min: 11, code: 'BE1', points: 2, al: 7 },
  { min: 0, code: 'BE2', points: 1, al: 8 },
];

function getRubric(mark) {
  return RUBRIC_BANDS.find((band) => mark >= band.min) || RUBRIC_BANDS[RUBRIC_BANDS.length - 1];
}

function createReportLearner(learner, position, filters) {
  const keys = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3'];
  const labels = [
    'English',
    'Kiswahili / KSL',
    learner.pathway === 'STEM' ? 'Mathematics - Core Mathematics' : 'Mathematics - Essential Mathematics',
    'Community Service Learning (CSL)',
    ...(PATHWAY_ELECTIVES[learner.pathway] || PATHWAY_ELECTIVES.STEM),
  ];
  const subjects = keys.map((key, index) => {
    const pct = Number(learner.scores[key]) || 0;
    const rubric = getRubric(pct);
    return {
      no: index + 1,
      name: labels[index],
      desc: index < 4 ? 'Compulsory core learning area' : `${learner.pathway} pathway elective`,
      rubric: rubric.code,
      al: rubric.al,
      pct,
      points: pct,
      comment: 'Performance recorded for this learning area.',
      next: 'Review learning progress with the class teacher.',
    };
  });
  const totalPoints = subjects.reduce((total, subject) => total + getRubric(subject.pct).points, 0);
  const totalAL = subjects.reduce((total, subject) => total + subject.al, 0);

  return {
    ...learner,
    grade: filters.grade,
    term: filters.term,
    track: learner.pathway,
    subjects,
    nonExamined: [
      { name: 'Physical Education (PE)', level: 'ME', comment: 'Rubric assessment' },
      { name: 'ICT Skills', level: 'ME', comment: 'Rubric assessment' },
      { name: 'Pastoral / Religious Instruction', level: 'ME', comment: 'Rubric assessment' },
    ],
    competencies: [],
    totalPoints,
    meanScore: learner.mean,
    meanAL: (totalAL / subjects.length).toFixed(2),
    overallPosition: position,
    overallTotal: 8,
    streamPosition: position,
    streamTotal: 8,
    pathwayPosition: position,
    pathwayTotal: 8,
  };
}

export default function AnalyticsPage() {
  const { currentSchool } = useSchool();
  const { filters, setFilters, selectedLearner, setSelectedLearner } = useAnalytics();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [search, setSearch] = useState('');
  const [polygonMode, setPolygonMode] = useState('subjects');

  const learners = useMemo(() => ([
    { admNo: 'ADM001', name: 'Achieng Mary', pathway: 'STEM', stream: '10A', total: 557, mean: 79.6, meanAL: 2.1, scores: { english: 78, kiswahili: 82, mathematics: 85, csl: 80, e1: 79, e2: 76, e3: 77 } },
    { admNo: 'ADM006', name: 'Mercy Wanjiku', pathway: 'Social Sciences', stream: '10A', total: 543, mean: 77.6, meanAL: 2.3, scores: { english: 88, kiswahili: 85, mathematics: 83, csl: 87, e1: 86, e2: 84, e3: 85 } },
    { admNo: 'ADM004', name: 'Grace Muthoni', pathway: 'Arts & Sports Science', stream: '10A', total: 540, mean: 77.1, meanAL: 2.4, scores: { english: 84, kiswahili: 86, mathematics: 82, csl: 88, e1: 88, e2: 84, e3: 90 } },
    { admNo: 'ADM008', name: 'Purity Akinyi', pathway: 'STEM', stream: '10A', total: 530, mean: 75.7, meanAL: 2.6, scores: { english: 83, kiswahili: 80, mathematics: 77, csl: 81, e1: 83, e2: 81, e3: 79 } },
    { admNo: 'ADM003', name: 'Faith Njeri', pathway: 'Social Sciences', stream: '10A', total: 511, mean: 73.0, meanAL: 2.9, scores: { english: 74, kiswahili: 78, mathematics: 71, csl: 76, e1: 74, e2: 78, e3: 81 } },
    { admNo: 'ADM007', name: 'Kevin Mwangi', pathway: 'Arts & Sports Science', stream: '10A', total: 506, mean: 72.3, meanAL: 3.0, scores: { english: 79, kiswahili: 77, mathematics: 75, csl: 78, e1: 80, e2: 76, e3: 82 } },
    { admNo: 'ADM005', name: 'Daniel Otieno', pathway: 'STEM', stream: '10A', total: 486, mean: 69.4, meanAL: 3.4, scores: { english: 72, kiswahili: 76, mathematics: 70, csl: 74, e1: 72, e2: 74, e3: 73 } },
    { admNo: 'ADM002', name: 'Brian Otieno', pathway: 'STEM', stream: '10A', total: 478, mean: 68.3, meanAL: 3.6, scores: { english: 68, kiswahili: 71, mathematics: 69, csl: 72, e1: 68, e2: 71, e3: 69 } },
  ]), []);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return learners.filter((learner) => {
      const matchesSearch = !query ||
        learner.name.toLowerCase().includes(query) ||
        learner.admNo.toLowerCase().includes(query);
      const matchesPathway = filters.pathway === 'All' || learner.pathway === filters.pathway;
      const matchesStream = filters.stream === 'All' || learner.stream === filters.stream;
      return matchesSearch && matchesPathway && matchesStream;
    });
  }, [learners, search, filters.pathway, filters.stream]);

  const rankedLearners = useMemo(() => {
    const sorted = [...filtered].sort((a, b) => b.total - a.total);
    return sorted.map((learner, index) => {
      const pathwayPosition = sorted
        .filter((candidate) => candidate.pathway === learner.pathway)
        .findIndex((candidate) => candidate.admNo === learner.admNo) + 1;
      const streamPosition = sorted
        .filter((candidate) => candidate.stream === learner.stream)
        .findIndex((candidate) => candidate.admNo === learner.admNo) + 1;
      return {
        ...learner,
        position: index + 1,
        overallPosition: index + 1,
        streamPosition,
        pathwayPosition,
        grade: filters.grade,
        totalPoints: learner.total,
        meanScore: learner.mean,
      };
    });
  }, [filtered, filters.grade]);

  const selected = useMemo(
    () => learners.find((learner) => learner.admNo === selectedLearner?.admNo) || rankedLearners[0] || learners[0],
    [learners, rankedLearners, selectedLearner],
  );

  const summary = useMemo(() => {
    const mean = filtered.length
      ? filtered.reduce((total, learner) => total + learner.mean, 0) / filtered.length
      : 0;
    const meanAL = filtered.length
      ? filtered.reduce((total, learner) => total + learner.meanAL, 0) / filtered.length
      : 0;
    return { mean, meanAL, topLearner: rankedLearners[0] };
  }, [filtered, rankedLearners]);

  const streamAvg = useMemo(() => {
    const keys = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3'];
    return Object.fromEntries(keys.map((key) => [
      key,
      filtered.length
        ? filtered.reduce((total, learner) => total + (learner.scores[key] || 0), 0) / filtered.length
        : 0,
    ]));
  }, [filtered]);

  const gapItems = useMemo(() => {
    const labels = {
      english: 'English',
      kiswahili: 'Kiswahili / KSL',
      mathematics: selected?.pathway === 'STEM' ? 'Mathematics - Core' : 'Mathematics - Essential',
      csl: 'CSL',
      e1: 'Elective 1',
      e2: 'Elective 2',
      e3: 'Elective 3',
    };
    return Object.entries(labels).map(([key, label]) => ({
      key,
      label,
      learnerScore: selected?.scores[key] || 0,
      streamScore: streamAvg[key] || 0,
    }));
  }, [selected, streamAvg]);

  const reportPosition = rankedLearners.findIndex((learner) => learner.admNo === selected?.admNo) + 1;
  const reportLearner = selected ? createReportLearner(selected, reportPosition || selected.position || 1, filters) : null;
  const reportSchool = {
    code: currentSchool?.code || 'ECS',
    name: currentSchool?.name || 'Embu County Senior School',
    county: currentSchool?.county || 'Embu',
    subCounty: currentSchool?.sub_county || currentSchool?.subCounty || 'Manyatta',
    motto: currentSchool?.motto || 'Knowledge is Power',
    schoolCode: currentSchool?.school_code || currentSchool?.schoolCode || currentSchool?.code || 'ECS',
  };

  const selectLearner = (learner) => {
    setSelectedLearner(learner);
    setActiveSection('report');
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % SECTIONS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + SECTIONS.length) % SECTIONS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = SECTIONS.length - 1;
    else return;

    event.preventDefault();
    const nextSection = SECTIONS[nextIndex].id;
    setActiveSection(nextSection);
    document.getElementById(`analytics-tab-${nextSection}`)?.focus();
  };

  return (
    <div className="page analytics-page analytics-workspace">
      <header className="analytics-school-header">
        <div className="analytics-school-brand">
          <span className="analytics-school-mark">{(currentSchool?.code || 'C').charAt(0)}</span>
          <div>
            <p className="analytics-brand-name">CEREVYON TECHNOLOGIES</p>
            <p className="analytics-school-name">
              {currentSchool?.name || 'Embu County Senior School'}
              {' · Code '}{currentSchool?.code || 'ECS'}
            </p>
          </div>
        </div>
        <div className="analytics-school-meta">
          <span>{filters.term}</span>
          <span>Academic Year {filters.academicYear}</span>
          <span>Grade {filters.grade} · Stream {filters.stream}</span>
        </div>
      </header>

      <nav className="analytics-tabs" aria-label="Analytics sections" role="tablist">
        {SECTIONS.map(({ id, label, icon: Icon }, index) => (
          <button
            key={id}
            id={`analytics-tab-${id}`}
            className={`analytics-tab${activeSection === id ? ' active' : ''}`}
            type="button"
            role="tab"
            aria-selected={activeSection === id}
            aria-controls={`analytics-panel-${id}`}
            tabIndex={activeSection === id ? 0 : -1}
            onClick={() => setActiveSection(id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            <Icon aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      <section
        id="analytics-panel-dashboard"
        className="analytics-tab-panel"
        role="tabpanel"
        aria-labelledby="analytics-tab-dashboard"
        hidden={activeSection !== 'dashboard'}
      >
        <div className="analytics-page-heading">
          <div>
            <p className="analytics-eyebrow">Senior School · CBE Analytics</p>
            <h1>Term performance at a glance</h1>
            <p>Seven examined learning areas. Non-examined areas are excluded from totals.</p>
          </div>
          <div className="analytics-filters">
            <span className="analytics-filter-title"><FaFilter /> Filters</span>
            <label>Pathway
              <select value={filters.pathway} onChange={(event) => setFilters({ pathway: event.target.value })}>
                <option value="All">All</option>
                <option value="STEM">STEM</option>
                <option value="Social Sciences">Social Sciences</option>
                <option value="Arts & Sports Science">Arts &amp; Sports</option>
              </select>
            </label>
            <label>Stream
              <select value={filters.stream} onChange={(event) => setFilters({ stream: event.target.value })}>
                <option value="All">All</option>
                <option value="10A">10A</option>
                <option value="10B">10B</option>
              </select>
            </label>
          </div>
        </div>

        <div className="analytics-overview-kpis">
          <article className="analytics-overview-kpi">
            <span>Total Learners</span>
            <strong>{filtered.length}</strong>
            <small>Grade {filters.grade} · Stream {filters.stream}</small>
          </article>
          <article className="analytics-overview-kpi">
            <span>School Mean</span>
            <strong>{summary.mean.toFixed(1)}</strong>
            <small>Across 7 examined areas</small>
          </article>
          <article className="analytics-overview-kpi">
            <span>School Mean AL</span>
            <strong>{summary.meanAL.toFixed(2)}</strong>
            <small>Average achievement level</small>
          </article>
          <article className="analytics-overview-kpi">
            <span>Top Learner</span>
            <strong className="analytics-top-learner">{summary.topLearner?.name || '—'}</strong>
            <small>{summary.topLearner ? `Total ${summary.topLearner.total} · Mean ${summary.topLearner.mean}` : 'No learners match these filters'}</small>
          </article>
        </div>

        <div className="analytics-overview-grid">
          <section className="card analytics-overview-table">
            <div className="analytics-section-heading">
              <div>
                <h2>Top learners</h2>
                <p>Select a learner to open their report card.</p>
              </div>
              <button type="button" className="analytics-inline-link" onClick={() => setActiveSection('rankings')}>
                View rankings <FaTrophy />
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Adm</th><th>Name</th><th>Pathway</th><th>Total</th><th>Mean</th><th>Mean AL</th><th>Position</th></tr>
                </thead>
                <tbody>
                  {rankedLearners.slice(0, 5).map((learner) => (
                    <tr key={learner.admNo}>
                      <td>{learner.admNo}</td>
                      <td>
                        <button className="analytics-learner-link" type="button" onClick={() => selectLearner(learner)}>
                          {learner.name}
                        </button>
                      </td>
                      <td>{learner.pathway}</td>
                      <td>{learner.total}</td>
                      <td>{learner.mean.toFixed(1)}</td>
                      <td>{learner.meanAL.toFixed(2)}</td>
                      <td><span className="analytics-position">{learner.position}</span></td>
                    </tr>
                  ))}
                  {rankedLearners.length === 0 && (
                    <tr><td colSpan="7">No learners match these filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card analytics-overview-chart">
            <div className="analytics-section-heading">
              <div>
                <h2>Performance polygon</h2>
                <p>{selected?.name || 'No learner selected'} · Compared with stream average</p>
              </div>
              <label className="analytics-learner-select">
                Learner
                <select
                  aria-label="Polygon learner"
                  value={selected?.admNo || ''}
                  onChange={(event) => {
                    const learner = learners.find((item) => item.admNo === event.target.value);
                    if (learner) setSelectedLearner(learner);
                  }}
                >
                  {learners.map((learner) => (
                    <option key={learner.admNo} value={learner.admNo}>{learner.name}</option>
                  ))}
                </select>
              </label>
            </div>
            {selected && (
              <>
                <div className="analytics-polygon-toggle" role="group" aria-label="Polygon metric">
                  <button
                    type="button"
                    className={polygonMode === 'subjects' ? 'active' : ''}
                    aria-pressed={polygonMode === 'subjects'}
                    onClick={() => setPolygonMode('subjects')}
                  >
                    Subjects
                  </button>
                  <button
                    type="button"
                    className={polygonMode === 'competencies' ? 'active' : ''}
                    aria-pressed={polygonMode === 'competencies'}
                    onClick={() => setPolygonMode('competencies')}
                  >
                    Competencies
                  </button>
                </div>
                {polygonMode === 'subjects' ? (
                  <AnalyticsPolygon learner={selected} streamAvg={streamAvg} mode="subjects" compact />
                ) : (
                  <p className="analytics-no-data">Competency results are not available for this learner yet.</p>
                )}
              </>
            )}
          </section>
        </div>

        {selected && <GapAnalysisBox learner={selected} items={gapItems} mode="marks" />}
      </section>

      <section
        id="analytics-panel-results"
        className="analytics-tab-panel"
        role="tabpanel"
        aria-labelledby="analytics-tab-results"
        hidden={activeSection !== 'results'}
      >
        <ResultEntryForm filters={filters} onChange={(next) => setFilters(next)} />
      </section>

      <section
        id="analytics-panel-rankings"
        className="analytics-tab-panel"
        role="tabpanel"
        aria-labelledby="analytics-tab-rankings"
        hidden={activeSection !== 'rankings'}
      >
        <div className="analytics-page-heading">
          <div>
            <p className="analytics-eyebrow">Senior School · CBE Analytics</p>
            <h1>Learner rankings</h1>
            <p>Search and compare learner performance by pathway and stream.</p>
          </div>
          <div className="analytics-filters">
            <label>Search learners
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name or admission number"
              />
            </label>
          </div>
        </div>
        <RankingTable learners={rankedLearners} onLearnerClick={selectLearner} />
      </section>

      <section
        id="analytics-panel-report"
        className="analytics-tab-panel"
        role="tabpanel"
        aria-labelledby="analytics-tab-report"
        hidden={activeSection !== 'report'}
      >
        <div className="analytics-page-heading analytics-no-print">
          <div>
            <p className="analytics-eyebrow">Senior School · CBE Analytics</p>
            <h1>Learner report card</h1>
            <p>Select a learner to view their term report.</p>
          </div>
          <div className="analytics-report-controls">
            <label className="analytics-learner-select">
              Learner
              <select
                aria-label="Report card learner"
                value={selected?.admNo || ''}
                onChange={(event) => {
                  const learner = learners.find((item) => item.admNo === event.target.value);
                  if (learner) setSelectedLearner(learner);
                }}
              >
                {learners.map((learner) => (
                  <option key={learner.admNo} value={learner.admNo}>{learner.name} ({learner.admNo})</option>
                ))}
              </select>
            </label>
            <button type="button" className="analytics-print-button" onClick={() => window.print()}>
              <FaPrint /> Print A4
            </button>
          </div>
        </div>
        {reportLearner && <ReportCard learner={reportLearner} school={reportSchool} />}
      </section>

      <section
        id="analytics-panel-rubrics"
        className="analytics-tab-panel"
        role="tabpanel"
        aria-labelledby="analytics-tab-rubrics"
        hidden={activeSection !== 'rubrics'}
      >
        <RubricSettingsPage />
      </section>

      <p className="analytics-footer"><FaUsers /> {currentSchool?.name || 'Embu County Senior School'} · CBE Analytics</p>
    </div>
  );
}
