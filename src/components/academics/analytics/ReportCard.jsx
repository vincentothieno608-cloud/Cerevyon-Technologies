import AnalyticsPolygon from './AnalyticsPolygon.jsx'
import {
  FaSchool,
  FaUser,
  FaIdCard,
  FaLayerGroup,
  FaRoute,
  FaFileAlt,
  FaTrophy,
  FaChartBar,
  FaPen,
  FaStar,
} from 'react-icons/fa'

export default function ReportCard({ learner, school }) {
  // Fallback data - for preview when no props passed
  const data = learner || {
    name: '',
    admNo: '',
    grade: 10,
    stream: '10A',
    pathway: 'STEM',
    track: 'Pure Sciences',
    term: 'Term 2 2026',
    totalPoints: 52,
    meanScore: 78.5,
    meanAL: 7.43,
    overallPosition: 1,
    overallTotal: 120,
    streamPosition: 1,
    streamTotal: 35,
    pathwayPosition: 1,
    pathwayTotal: 48,
    // FIXED CBE ORDER: Rows 1-4 Core, Rows 5-7 Electives
    subjects: [
      {
        no: 1,
        name: 'English',
        desc: 'Reading, communication, academic writing',
        rubric: 'ME1',
        al: 6,
        pct: 66,
        comment: 'Good progress',
        next: 'Work on essay structure',
      },
      {
        no: 2,
        name: 'Kiswahili',
        desc: 'National language proficiency',
        rubric: 'EE2',
        al: 7,
        pct: 82,
        comment: 'Very strong',
        next: 'Maintain level',
      },
      {
        no: 3,
        name: 'Mathematics - Core Mathematics',
        desc: 'Core Maths for STEM',
        rubric: 'EE1',
        al: 8,
        pct: 95,
        comment: 'Exceptional',
        next: 'Extension work',
      },
      {
        no: 4,
        name: 'Community Service Learning (CSL)',
        desc: 'Community projects, civic responsibility',
        rubric: 'ME1',
        al: 6,
        pct: 68,
        comment: 'Active participant',
        next: 'Lead a project',
      },
      {
        no: 5,
        name: 'Biology',
        desc: 'STEM Elective',
        rubric: 'EE2',
        al: 7,
        pct: 80,
        comment: 'Strong practicals',
        next: 'Revise genetics',
      },
      {
        no: 6,
        name: 'Chemistry',
        desc: 'STEM Elective',
        rubric: 'ME1',
        al: 6,
        pct: 70,
        comment: 'Improving',
        next: 'Practice mole concept',
      },
      {
        no: 7,
        name: 'Physics',
        desc: 'STEM Elective',
        rubric: 'EE2',
        al: 7,
        pct: 85,
        comment: 'Excellent',
        next: 'Maintain level',
      },
    ],
    nonExamined: [
      { name: 'Physical Education (PE)', level: 'ME', comment: 'Active and disciplined' },
      { name: 'ICT Skills', level: 'EE', comment: 'Confident with tools' },
      {
        name: 'Pastoral / Religious Instruction',
        level: 'ME',
        comment: 'Respectful, participates well',
      },
    ],
    competencies: [
      { name: 'Communication', al: 7 },
      { name: 'Critical Thinking', al: 8 },
      { name: 'Creativity', al: 6 },
      { name: 'Citizenship', al: 7 },
      { name: 'Digital Literacy', al: 8 },
      { name: 'Self-Efficacy', al: 6 },
      { name: 'Learning to Learn', al: 7 },
    ],
    teacherComment:
      'Amina is a disciplined and focused learner. She should push Creativity to reach EE.',
    principalComment: 'Keep up the excellent work. Aim for EE1 in all subjects.',
  }

  const schoolData = school || {
    code: 'ECS',
    name: '',
    county: 'Embu',
    subCounty: 'Manyatta',
    motto: 'Competency • Character • Community',
    schoolCode: '12345',
  }

  return (
    <div className="a4">
      {/* ===== SCHOOL HEADER - THE SELECTED SCHOOL, NOT CEREVYON ===== */}
      <div className="a4-header">
        <div className="badge-circle">
          <FaSchool /> {schoolData.code}
        </div>
        <div className="a4-school-info">
          <h2>{schoolData.name.toUpperCase()}</h2>
          <p>
            School Code: {schoolData.schoolCode} • {schoolData.county} County •{' '}
            {schoolData.subCounty} Sub-County • {data.term}
          </p>
          <p className="a4-motto">{schoolData.motto}</p>
        </div>
        <div className="a4-report-title">
          <FaFileAlt /> REPORT CARD
        </div>
      </div>

      {/* ===== LEARNER INFO BAR ===== */}
      <div className="learner-bar">
        <span>
          <FaUser /> {data.name}
        </span>
        <span>
          <FaIdCard /> {data.admNo}
        </span>
        <span>
          <FaLayerGroup /> Grade {data.grade} • {data.stream}
        </span>
        <span>
          <FaRoute /> {data.pathway} • {data.track}
        </span>
      </div>

      {/* ===== MAIN TABLE - FIXED ORDER ===== */}
      <table className="a4-table">
        <thead>
          <tr>
            <th>No</th>
            <th>Subject</th>
            <th>Rubric</th>
            <th>AL</th>
            <th>%</th>
            <th>Teacher Comment</th>
            <th>Next Steps</th>
          </tr>
        </thead>
        <tbody>
          {data.subjects.map((s) => (
            <tr key={s.no}>
              <td>{s.no}</td>
              <td>
                <b>{s.name}</b>
                <br />
                <small>{s.desc}</small>
              </td>
              <td>
                <span className={`badge badge-${s.rubric.slice(0, 2)}`}>{s.rubric}</span>
              </td>
              <td>{s.al}</td>
              <td>{s.pct}%</td>
              <td>{s.comment}</td>
              <td>{s.next}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ===== ANALYTICS POLYGON ON REPORT CARD ===== */}
      <div className="a4-polygon-wrap">
        <AnalyticsPolygon learner={data} compact={true} />
      </div>

      {/* ===== NON-EXAMINED AREAS - RUBRIC ONLY, NO POINTS ===== */}
      <div className="non-exam">
        <p className="non-exam-title">
          <FaStar /> Non-Examined Mandatory Areas — Rubric Ratings Only (No Points)
        </p>
        <div className="non-exam-row">
          {data.nonExamined.map((n) => (
            <div key={n.name} className="non-exam-item">
              <b>{n.name}</b>
              <span className={`badge badge-${n.level}`}>{n.level}</span>
              <small>{n.comment}</small>
            </div>
          ))}
        </div>
      </div>

      {/* ===== CORE COMPETENCIES ===== */}
      {data.competencies.length > 0 && (
        <div className="core-comp">
          <p>
            <FaChartBar /> Core Competencies:
          </p>
          <div className="core-comp-row">
            {data.competencies.map((c) => (
              <span key={c.name} className="core-chip">
                {c.name}: <b>AL {c.al}</b>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ===== TOTALS BAR ===== */}
      <div className="totals">
        <span>
          <FaTrophy /> Total {data.totalPoints}/56
        </span>
        <span>Mean {data.meanScore}%</span>
        <span>Mean AL {data.meanAL}</span>
        <span>
          Overall {data.overallPosition}/{data.overallTotal}
        </span>
        <span>
          Stream {data.streamPosition}/{data.streamTotal}
        </span>
        <span>
          Pathway {data.pathwayPosition}/{data.pathwayTotal}
        </span>
      </div>

      {/* ===== COMMENTS ===== */}
      {(data.teacherComment || data.principalComment) && (
        <div className="a4-comments">
          {data.teacherComment && (
            <p>
              <FaPen /> <b>Class Teacher:</b> {data.teacherComment}
            </p>
          )}
          {data.principalComment && (
            <p>
              <b>Principal:</b> {data.principalComment}
            </p>
          )}
        </div>
      )}

      {/* ===== SIGNATURES ===== */}
      <div className="sigs">
        <span>Class Teacher ________</span>
        <span>Principal ________</span>
        <span>Parent ________</span>
      </div>

      <p className="footer">Powered by CEREVYON TECHNOLOGIES</p>
    </div>
  )
}
