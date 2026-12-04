import React from 'react'
import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { getBackendHealth } from './api.js'

// --- AUTH IMPORTS (new) ---
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import ComingSoon from './components/ComingSoon'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import { FaUsers, FaBrain, FaCalendarCheck, FaWallet, FaArrowRight, FaStar } from 'react-icons/fa'
import ResetPassword from './pages/ResetPassword'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import AILearningPage from './pages/academics/ai-learning/AILearningPage'
import UploadQuestionPage from './pages/academics/ai-learning/UploadQuestionPage'
import PracticePage from './pages/academics/ai-learning/PracticePage'
import StudyPlanPage from './pages/academics/ai-learning/StudyPlanPage'
import AnalyticsPage from './pages/academics/analytics/AnalyticsPage'
import { AnalyticsProvider } from './context/academics/analytics/AnalyticsContext';
import { RubricProvider } from './context/academics/analytics/RubricContext';
import { SchoolProvider } from './context/academics/analytics/SchoolContext';
import AdminDashboard from './pages/administration/AdminDashboard';

const features = [
  { icon: <FaUsers size={24} />, title: 'Student Management', desc: 'Admissions, profiles, and records in one place.' },
  { icon: <FaBrain size={24} />, title: 'Artificial Intelligence', desc: 'AI insights, auto-grading and smart predictions.' },
  { icon: <FaCalendarCheck size={24} />, title: 'Attendance & Timetable', desc: 'Smart scheduling and QR attendance in seconds.' },
  { icon: <FaWallet size={24} />, title: 'Fees & Finance', desc: 'Fee tracking, invoices and payments made easy.' },
]

// --- YOUR ORIGINAL PAGE, RENAMED TO HomePage ---
function HomePage() {
  const [connectionStatus, setConnectionStatus] = useState('checking')
  const navigate = useNavigate()
  const { isAuthenticated, logout } = useAuth()

  useEffect(() => {
    const controller = new AbortController()
    getBackendHealth(controller.signal)
      .then((health) => {
        setConnectionStatus(
          health.status === 'ok' && health.supabaseConfigured
            ? 'connected'
            : 'configuration-needed',
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setConnectionStatus('unavailable')
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <div className="page">
      {/* NAVBAR */}
      <header className="nav">
        <div className="nav-inner">
          <div className="logo">
            <span className="logo-icon">
              <img src="/cerevyon-logo.png" alt="" />
            </span>
            <div>
              <strong>CEREVYON</strong>
              <small>TECHNOLOGIES</small>
            </div>
          </div>
          <nav className="nav-links">
            <Link to="/">Home</Link>
            <a href="#features">Features</a>
            <a href="#schools">For Schools</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <button className="btn-outline" onClick={() => navigate('/dashboard')}>Dashboard</button>
                <button className="btn-primary" onClick={async () => { await logout(); navigate('/'); }}>Logout</button>
              </>
            ) : (
              <>
                <button className="btn-outline" onClick={() => navigate('/login')}>Login</button>
                <button className="btn-primary" onClick={() => navigate('/login')}>Get Started</button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <main>
        <section className="hero">
          <div className="hero-inner">
            <span className="badge"> <FaStar /> Trusted by 500+ Schools</span>
            <h1>
              INNOVATING TODAY.<br />
              <span className="green-text">ENGINEERING TOMORROW.</span>
            </h1>
            <p>
              CEREVYON is a smart school management platform for students,
              teachers and parents — shaping the future of education through technology.
            </p>
            <div className="hero-btns">
              <button className="btn-primary big" onClick={() => navigate('/login')}>Explore Our Solutions <FaArrowRight /></button>
              <button className="btn-white big">Book a Demo</button>
            </div>
            <div className="stats">
              <div><b>500+</b><span>Schools</span></div>
              <div><b>120k+</b><span>Students</span></div>
              <div><b>99.9%</b><span>Uptime</span></div>
              <div><b>4.9 <FaStar style={{color:'#f59e0b', fontSize:14}} /></b><span>Rating</span></div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="features" id="features">
          <h2>Everything Your School Needs. <span className="green-text">In One Place.</span></h2>
          <p className="section-sub">Simple, powerful tools for modern schools.</p>
          <div className="grid">
            {features.map((f) => (
              <div className="card" key={f.title}>
                <div className="card-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                <a href="#">Learn more <FaArrowRight size={12} /></a>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="cta" id="contact">
          <h2>LET'S BUILD THE FUTURE TOGETHER.</h2>
          <p>Ready to transform your school? Let's get started today.</p>
          <div className="cta-btns">
            <button className="btn-white big">Get in Touch</button>
            <button className="btn-ghost big">Talk to Sales</button>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="logo">
            <span className="logo-icon">
              <img src="/cerevyon-logo.png" alt="" />
            </span>
            <div><strong>CEREVYON</strong><small>TECHNOLOGIES</small></div>
          </div>
          <p>Creating innovative digital experiences for education.</p>
          <div className="footer-links">
            <a href="#">About</a>
            <a href="#">Features</a>
            <a href="#">Contact</a>
          </div>
          <p className={`connection-status ${connectionStatus}`} role="status">
            {connectionStatus === 'checking' && 'Checking backend connection…'}
            {connectionStatus === 'connected' && 'Backend connected · Supabase configured'}
            {connectionStatus === 'configuration-needed' && 'Backend connected · Supabase needs configuration'}
            {connectionStatus === 'unavailable' && 'Backend unavailable'}
          </p>
        </div>
        <div className="copyright">© 2026 CEREVYON TECHNOLOGIES. All rights reserved.</div>
      </footer>
    </div>
  )
}

// --- NEW App: keeps your landing page + adds auth routes ---
export default function App() {
  return (
    <AuthProvider>
      <SchoolProvider>
        <RubricProvider>
          <AnalyticsProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/administration" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/academics" element={<Navigate to="/academics/learning" replace />} />
                <Route path="/academics/ai-learning" element={<ProtectedRoute><AILearningPage /></ProtectedRoute>} />
                <Route path="/academics/ai-learning/upload" element={<ProtectedRoute><UploadQuestionPage /></ProtectedRoute>} />
                <Route path="/academics/ai-learning/practice" element={<ProtectedRoute><PracticePage /></ProtectedRoute>} />
                <Route path="/academics/ai-learning/study-plan" element={<ProtectedRoute><StudyPlanPage /></ProtectedRoute>} />
                <Route path="/finance" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />
                <Route path="/academics/learning" element={<ProtectedRoute><ComingSoon title="STUDENT LEARNING" desc="Personalized learning tools and student progress." /></ProtectedRoute>} />
                <Route path="/academics/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
                <Route path="/academics/timetable" element={<ProtectedRoute><ComingSoon title="TIMETABLE" desc="Class schedules and timetable management." /></ProtectedRoute>} />
                <Route path="/academics/attendance" element={<ProtectedRoute><ComingSoon title="ATTENDANCE" desc="Attendance tracking and reporting." /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AnalyticsProvider>
        </RubricProvider>
      </SchoolProvider>
    </AuthProvider>
  )
}
