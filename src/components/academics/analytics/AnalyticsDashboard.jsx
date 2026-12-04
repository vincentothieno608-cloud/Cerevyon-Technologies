// src/components/academics/analytics/AnalyticsDashboard.jsx
// CEREVYON TECHNOLOGIES - Analytics Dashboard Overview
// Icons: react-icons ONLY - no emojis
import { Link } from 'react-router-dom';
import {
  FaChartBar,
  FaTrophy,
  FaUsers,
  FaSchool,
  FaArrowUp,
  FaArrowDown,
  FaEye,
  FaPen,
  FaFileAlt,
  FaSlidersH,
} from 'react-icons/fa';
import KpiCard from './KpiCard.jsx';
import AnalyticsPolygon from './AnalyticsPolygon.jsx';
import PathwayAnalytics from './PathwayAnalytics.jsx';
import SubjectAnalytics from './SubjectAnalytics.jsx';
// src/pages/academics/analytics/AnalyticsPage.jsx
// src/pages/academics/analytics/RankingsPage.jsx
// src/pages/academics/analytics/ResultEntryPage.jsx
import '../../../styles/analytics.css';
export default function AnalyticsDashboard({ school, learners, streamAvg }) {
  const schoolData = school || {
    name: 'Embu County Senior School',
    code: 'ECS',
  };

  // Sample data - replaced by API in real app
  const sampleLearner = (learners && learners[0]) || {
    name: 'Amina Wanjiru',
    admNo: 'ECS/2026/001',
    competencies: [
      { name: 'Communication', al: 7 },
      { name: 'Critical Thinking', al: 8 },
      { name: 'Creativity', al: 6 },
      { name: 'Citizenship', al: 7 },
      { name: 'Digital Literacy', al: 8 },
      { name: 'Self-Efficacy', al: 6 },
      { name: 'Learning to Learn', al: 7 },
    ],
    subjects: [
      { name: 'English', points: 6 },
      { name: 'Kiswahili', points: 7 },
      { name: 'Mathematics', points: 8 },
      { name: 'CSL', points: 6 },
      { name: 'Biology', points: 7 },
      { name: 'Chemistry', points: 6 },
      { name: 'Physics', points: 7 },
    ],
  };

  return (
    <div className="analytics-dashboard">
      {/* Header */}
      <div className="dash-header">
        <div>
          <h1>
            <FaChartBar /> Analytics Dashboard
          </h1>
          <p>
            <FaSchool /> {schoolData.name} • Senior School • Grade 10-12 • CBE Kenya
            • Term 2 2026
          </p>
        </div>
        <div className="dash-actions">
          <Link to="/analytics/result-entry" className="btn">
            <FaPen /> Result Entry
          </Link>
          <Link to="/analytics/rankings" className="btn btn-outline">
            <FaTrophy /> Rankings
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-row">
        <KpiCard
          title="School Mean Score"
          value="68.4%"
          sub="Mean AL 6.21 (ME1)"
          icon={<FaChartBar />}
          trend="up"
          trendText="+2.1% vs Term 1"
        />
        <KpiCard
          title="Learners at ME & Above"
          value="78%"
          sub="EE 22% • ME 56% • AE 15% • BE 7%"
          icon={<FaUsers />}
          trend="up"
          trendText="+4% vs Term 1"
        />
        <KpiCard
          title="Top Stream"
          value="10 STEM-A"
          sub="Mean 71.2% • Mean AL 6.5"
          icon={<FaTrophy />}
          trend="up"
          trendText="Leading for 2 terms"
        />
        <KpiCard
          title="Top Pathway"
          value="STEM"
          sub="Mean 71.2% • 148 learners"
          icon={<FaSchool />}
          trend="down"
          trendText="-0.8% vs Term 1"
        />
      </div>

      {/* Rubric Distribution */}
      <div className="card rubric-dist">
        <h3>
          <FaChartBar /> Rubric Distribution — Whole School
        </h3>
        <div className="dist-bars">
          <div className="dist-row">
            <span>EE — Exceeding Expectations</span>
            <div className="bar"><div className="fill fill-ee" style={{ width: '22%' }} /></div>
            <b>22%</b>
          </div>
          <div className="dist-row">
            <span>ME — Meeting Expectations</span>
            <div className="bar"><div className="fill fill-me" style={{ width: '56%' }} /></div>
            <b>56%</b>
          </div>
          <div className="dist-row">
            <span>AE — Approaching Expectations</span>
            <div className="bar"><div className="fill fill-ae" style={{ width: '15%' }} /></div>
            <b>15%</b>
          </div>
          <div className="dist-row">
            <span>BE — Below Expectations</span>
            <div className="bar"><div className="fill fill-be" style={{ width: '7%' }} /></div>
            <b>7%</b>
          </div>
        </div>
        <p className="dist-note">
          <FaArrowUp /> 78% at ME & above. Focus intervention on 22% at AE / BE.
        </p>
      </div>

      {/* Pathway + Subject Analytics */}
      <div className="dash-grid-2">
        <PathwayAnalytics />
        <SubjectAnalytics />
      </div>

      {/* Polygon - Featured Learner */}
      <div className="card">
        <div className="card-header">
          <h3>
            <FaChartBar /> Featured Learner Polygon — Top Learner
          </h3>
          <Link to={`/analytics/report-card/${encodeURIComponent(sampleLearner.admNo)}`} className="link">
            <FaEye /> View Full Report Card
          </Link>
        </div>
        <AnalyticsPolygon learner={sampleLearner} streamAvg={streamAvg} />
      </div>

      {/* Quick Links */}
      <div className="quick-links">
        <Link to="/analytics/rankings" className="quick-card">
          <FaTrophy />
          <b>Rankings</b>
          <span>All / Pathway / Stream</span>
        </Link>
        <Link to="/analytics/result-entry" className="quick-card">
          <FaPen />
          <b>Result Entry</b>
          <span>Enter rubrics per learner</span>
        </Link>
        <Link to="/analytics/rubrics" className="quick-card">
          <FaSlidersH />
          <b>Rubric Settings</b>
          <span>Default + Admin Custom</span>
        </Link>
        <Link to="/analytics/report-card/ECS%2F2026%2F001" className="quick-card">
          <FaFileAlt />
          <b>Sample Report Card</b>
          <span>Amina — ECS/2026/001</span>
        </Link>
      </div>

      {/* Trend note */}
      <div className="card trend-note">
        <p>
          <FaArrowUp /> STEM is leading this term. <FaArrowDown /> Arts & Sports needs
          support in Creativity and Self-Efficacy — see Polygon Gap Analysis.
        </p>
      </div>
    </div>
  );
}