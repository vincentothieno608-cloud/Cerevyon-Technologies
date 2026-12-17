// Click learner (from Rankings / Analytics) -> A4 Report Card page

import '../../../styles/report-card.css'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FaArrowLeft, FaFileAlt, FaCalendarAlt, FaUser, FaChartLine } from 'react-icons/fa'
import ReportCard from '../../components/academics/analytics/ReportCard'
import AnalyticsPolygon from '../../components/academics/analytics/AnalyticsPolygon'
import GapAnalysisBox from '../../components/academics/analytics/GapAnalysisBox'
import { useAnalytics } from '../../context/academics/analytics/AnalyticsContext'
import { useSchool } from '../../context/academics/analytics/SchoolContext'
import { getLearnerReport } from '../../services/academics/analytics/reportCardService'
import { getPolygonData } from '../../services/academics/analytics/polygonService'

// Subjects polygon:
const subjectsData = await getPolygonData(learnerAdm, 'subjects', {
  schoolId: currentSchool.id, // from SchoolContext - default
  academicYear: filters.academicYear,
  term: filters.term,
  grade: filters.grade,
})
// subjectsData.labels -> ['English', 'Kiswahili / KSL', 'Mathematics - Core ...', 'CSL', 'Biology', ...]
// subjectsData.learnerScores -> [78, 82, 85, 80, 79, 76, 77]  (green)
// subjectsData.streamScores  -> [72, 75, 70, 74, 71, 69, 70]  (grey dashed)

// Competencies polygon:
const compData = await getPolygonData(learnerAdm, 'competencies', {
  schoolId,
  academicYear,
  term,
  grade,
})
// compData.labels -> ['Communication', 'Numeracy', 'Critical Thinking', 'Creativity', 'Collaboration & Citizenship']
const report = await getLearnerReport(learnerAdm, {
  schoolId: currentSchool.id, // from SchoolContext - default
  academicYear: filters.academicYear,
  term: filters.term,
  grade: filters.grade,
})
// report.results[7] -> File 8 ReportCard table
// report.nonExamined[3] -> PE / ICT / Pastoral rubric rows
// report.totals / report.positions / report.streamAvg / report.gapItems
//   -> Polygon + Gap + Positions below card
// Demo - replace with File 26 reportCardService.getLearnerReport(admNo)
const DEMO_LEARNERS = {}

export default function ReportCardPage() {
  const { admNo } = useParams()
  const navigate = useNavigate()
  const { currentSchool } = useSchool()
  const { filters, setFilters, selectedLearner } = useAnalytics()

  const [learnerAdm, setLearnerAdm] = useState(admNo || selectedLearner?.admNo || '')
  const [polygonMode, setPolygonMode] = useState('subjects') // 'subjects' | 'competencies'
  const [loading, setLoading] = useState(false)

  // When URL changes (click from Rankings), update selected learner
  useEffect(() => {
    if (admNo) setLearnerAdm(admNo)
  }, [admNo])

  // When wired: replace DEMO lookup with:
  // const data = await getLearnerReport(learnerAdm) // File 26
  const learner = useMemo(() => {
    return DEMO_LEARNERS[learnerAdm] || null
  }, [learnerAdm])

  const totals = useMemo(() => {
    const total = learner.results.reduce((sum, r) => sum + (r.marks || 0), 0)
    const totalAL = learner.results.reduce((sum, r) => sum + (r.al || 0), 0)
    const mean = learner.results.length ? total / learner.results.length : 0
    const meanAL = learner.results.length ? totalAL / learner.results.length : 0
    return { total, totalAL, mean, meanAL }
  }, [learner])

  const gapItems = useMemo(() => {
    const keys = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3']
    const labels = {}
    learner.results.forEach((r, i) => {
      labels[keys[i]] = r.subject
    })
    return keys.map((k) => ({
      key: k,
      label: labels[k] || k,
      learnerScore: learner.results[keys.indexOf(k)]?.marks || 0,
      streamScore: learner.streamAvg[k] || 0,
    }))
  }, [learner])

  const polygonLearner = useMemo(
    () => ({
      admNo: learner.admNo,
      name: learner.name,
      pathway: learner.pathway,
      scores: {
        english: learner.results[0]?.marks || 0,
        kiswahili: learner.results[1]?.marks || 0,
        mathematics: learner.results[2]?.marks || 0,
        csl: learner.results[3]?.marks || 0,
        e1: learner.results[4]?.marks || 0,
        e2: learner.results[5]?.marks || 0,
        e3: learner.results[6]?.marks || 0,
      },
    }),
    [learner],
  )

  const handleLearnerChange = (e) => {
    const next = e.target.value
    setLearnerAdm(next)
    navigate(`/analytics/report-card/${next}`)
  }

  if (loading)
    return (
      <div className="page">
        <p>Loading report card...</p>
      </div>
    )

  return (
    <div className="page report-card-page">
      {/* PAGE HEADER - NOT part of A4 card */}
      <div className="page-header no-print">
        <div className="header-left">
          <button className="btn-outline" type="button" onClick={() => navigate(-1)}>
            <FaArrowLeft /> Back
          </button>
          <span className="header-icon">
            <FaFileAlt />
          </span>
          <div>
            <h1>Report Card</h1>
            <p>
              {currentSchool?.name || ''} • {filters.term} • {learner?.name || ''} (
              {learner?.admNo || ''})
            </p>
          </div>
        </div>
        <div className="header-right">
          <label>
            <FaUser /> Learner
            <select value={learnerAdm} onChange={handleLearnerChange}></select>
          </label>
          <label>
            <FaCalendarAlt /> Term
            <select
              value={filters.term}
              onChange={(e) => setFilters({ ...filters, term: e.target.value })}
            >
              <option>Term 1 2026</option>
              <option>Term 2 2026</option>
              <option>Term 3 2026</option>
            </select>
          </label>
          <button
            className="btn-outline"
            type="button"
            onClick={() => navigate('/analytics/rankings')}
          >
            Back to Rankings
          </button>
        </div>
      </div>

      {/* A4 REPORT CARD - File 8 */}
      <ReportCard
        learner={learner}
        school={currentSchool}
        term={filters.term}
        totals={totals}
        polygonMode={polygonMode}
        onPolygonModeChange={setPolygonMode}
      />

      {/* BELOW CARD - Polygon + Gap (not part of A4 print, or second page if school wants it) */}
      <div className="report-card-below no-print">
        <div className="analytics-grid-2">
          <div className="card">
            <div className="card-header">
              <h3>
                <FaChartLine /> Analytics Polygon — {learner.name}
              </h3>
              <div className="toggle">
                <button
                  className={polygonMode === 'subjects' ? 'active' : ''}
                  onClick={() => setPolygonMode('subjects')}
                >
                  Subjects
                </button>
                <button
                  className={polygonMode === 'competencies' ? 'active' : ''}
                  onClick={() => setPolygonMode('competencies')}
                >
                  Competencies
                </button>
              </div>
            </div>
            <AnalyticsPolygon
              learner={polygonLearner}
              streamAvg={learner.streamAvg}
              mode={polygonMode}
            />
            <p className="card-note">Green = Learner • Grey dashed = Stream Average.</p>
          </div>

          <GapAnalysisBox
            learner={{ name: learner.name, admNo: learner.admNo, pathway: learner.pathway }}
            items={gapItems}
            mode="marks"
          />
        </div>

        <div className="card positions-card">
          <h3>Positions — {learner.name}</h3>
          <div className="positions-grid">
            <div>
              <span>Overall Position</span>
              <strong>
                {learner.overallPosition} / {learner.totalLearners}
              </strong>
            </div>
            <div>
              <span>Stream Position ({learner.stream})</span>
              <strong>
                {learner.streamPosition} / {learner.totalLearners}
              </strong>
            </div>
            <div>
              <span>Pathway Position ({learner.pathway})</span>
              <strong>{learner.pathwayPosition}</strong>
            </div>
            <div>
              <span>Mean Score</span>
              <strong>{totals.mean.toFixed(1)}%</strong>
            </div>
            <div>
              <span>Mean AL</span>
              <strong>{totals.meanAL.toFixed(2)}</strong>
            </div>
            <div>
              <span>Total (Rows 1-7)</span>
              <strong>{totals.total} / 700</strong>
            </div>
          </div>
          <p className="card-note">
            Total from Rows 1-7 examinable only. PE / ICT / Pastoral do not count toward Total. CBE
            top + school internal Mean / Position bottom — hybrid as agreed.
          </p>
        </div>
      </div>
    </div>
  )
}
