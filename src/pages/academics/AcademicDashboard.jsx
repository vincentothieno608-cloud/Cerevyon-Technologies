import { useNavigate } from 'react-router-dom'
import {
  FaArrowLeft,
  FaArrowRight,
  FaCalendarAlt,
  FaChartLine,
  FaGraduationCap,
  FaRobot,
} from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import './AcademicDashboard.css'

const ACADEMIC_FEATURES = [
  {
    icon: <FaChartLine />,
    title: 'Analytics',
    description: 'Review academic results and student performance insights.',
    color: 'var(--info-accent)',
    path: '/academics/analytics',
  },
  {
    icon: <FaRobot />,
    title: 'AI Learning',
    description: 'Get study support, practice questions, and personalized plans.',
    color: '#7c3aed',
    path: '/academics/ai-learning',
  },
  {
    icon: <FaCalendarAlt />,
    title: 'Timetable',
    description: 'View your assigned timetable.',
    color: '#0891b2',
    path: '/academics/timetable',
  },
]

export default function AcademicDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const name = user?.name || user?.email?.split('@')[0] || 'User'
  const isSchoolAdmin = ['school_admin', 'admin', 'Major Admin', 'principal', 'deputy'].includes(
    user?.role,
  )
  const visibleFeatures = ACADEMIC_FEATURES.filter((feature) => {
    if (feature.title === 'AI Learning') return true
    if (feature.title === 'Analytics') return isSchoolAdmin || user?.role === 'teacher'
    return isSchoolAdmin || user?.role === 'teacher'
  })

  return (
    <div className="academic-dash">
      <header className="academic-dash-top">
        <div className="dash-brand">
          <span className="dash-logo">
            <FaGraduationCap />
          </span>
          <div>
            <strong>CEREVYON</strong>
            <small>TECHNOLOGIES</small>
          </div>
        </div>
        <button className="academic-back" onClick={() => navigate('/dashboard')}>
          <FaArrowLeft /> Main Dashboard
        </button>
      </header>

      <main className="academic-dash-main">
        <section className="dash-welcome">
          <div>
            <span className="dash-role">Academics</span>
            <h1>Welcome to Academics, {name}</h1>
            <p>Choose an academic tool to continue.</p>
          </div>
        </section>

        <h2 className="dash-section-title">Academic Features</h2>
        <div className="dash-grid">
          {visibleFeatures.map((feature) => (
            <article className="dash-card" key={feature.title}>
              <div className="dash-card-top">
                <span
                  className="dash-card-icon"
                  style={{ background: `${feature.color}22`, color: feature.color }}
                >
                  {feature.icon}
                </span>
              </div>
              <span className="dash-tag">Academics</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <button className="dash-open" onClick={() => navigate(feature.path)}>
                Open <FaArrowRight />
              </button>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
