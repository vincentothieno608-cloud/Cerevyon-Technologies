// CEREVYON - AI Learning Main Page
// ACADEMICS > AI LEARNING
// NO Analytics student data. Profile = Grade + Pathway + Streak only.
// Responsive: Phone 1 col, Tablet 2 col, Laptop 2 col

import { Link } from 'react-router-dom'
import { FiUpload, FiCpu, FiTarget, FiCalendar, FiTrendingUp } from 'react-icons/fi'
import { AILearningProvider, useAILearning } from '../../../context/AILearningContext'
import UploadCard from '../../../components/academics/ai-learning/UploadCard'
import MarkingSchemeView from '../../../components/academics/ai-learning/MarkingSchemeView'
import AITutorChat from '../../../components/academics/ai-learning/AITutorChat'
import LearningPathCard from '../../../components/academics/ai-learning/LearningPathCard'
import { MOCK_PATH, MOCK_SCHOOL } from '../../../data/aiLearningMockData'
import { AI_BRAND, AI_BADGE, AI_TAGLINE, AI_FOOTER } from '../../../utils/aiBrand'
import '../../../styles/ai-learning.css'

const Inner = () => {
  const { profile } = useAILearning()

  return (
    <div className="ai-page">
      {/* Header */}
      <header className="ai-header">
        <div>
          <p className="ai-breadcrumb">ACADEMICS &gt; AI LEARNING</p>
          <h1>
            <span className="ai-badge">{AI_BADGE}</span>
          </h1>
          <p className="ai-tagline">{AI_TAGLINE}</p>
          <p>
            {MOCK_SCHOOL.name} | Grade {profile.grade} | {profile.pathway} | {profile.term}
          </p>
        </div>

        <div className="ai-stats">
          <span>
            <FiTrendingUp /> Streak {profile.streak} days
          </span>
          <span>XP {profile.xp}</span>
          <span>Level {profile.level}</span>
        </div>
      </header>

      {/* Nav */}
      <nav className="ai-nav">
        <Link to="/academics/ai-learning" className="active">
          <FiCpu /> {AI_BRAND} Tutor
        </Link>
        <Link to="/academics/ai-learning/upload">
          <FiUpload /> Upload Question
        </Link>
        <Link to="/academics/ai-learning/practice">
          <FiTarget /> Practice
        </Link>
        <Link to="/academics/ai-learning/study-plan">
          <FiCalendar /> Weekly Timetable
        </Link>
      </nav>

      {/* Hero goal */}
      <div className="ai-hero">
        <strong>Next Goal:</strong> {profile.nextGoal}
        <span className="ai-pill ai-pill-green">AI Online</span>
      </div>

      {/* Privacy note */}
      <div className="ai-privacy">
        AI Learning does not use Analytics marks or learner data. Timetable is built from subjects +
        topics only.
      </div>

      {/* Main grid - Upload + Result */}
      <div className="ai-main-grid">
        <UploadCard />
        <MarkingSchemeView />
      </div>

      {/* Tutor + Path */}
      <div className="ai-main-grid">
        <AITutorChat />

        <div className="ai-card">
          <h3 className="ai-card-title">
            <FiTarget /> My Learning Path
          </h3>
          <p className="ai-muted">By subject + topic - focus where you need practice.</p>
          <div className="ai-path-grid">
            {MOCK_PATH.map((item) => (
              <LearningPathCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </div>

      <footer className="ai-footer">{AI_FOOTER}</footer>
    </div>
  )
}

const AILearningPage = () => (
  <AILearningProvider>
    <Inner />
  </AILearningProvider>
)

export default AILearningPage
