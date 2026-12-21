import React from 'react'
import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { getBackendHealth } from './api.js'
import TimetableShell from './components/academics/timetable/TimetableShell'
import TeacherTimetablePage from './pages/academics/timetable/TeacherTimetablePage'

import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { ConfirmProvider } from './context/ConfirmContext'
import ProtectedRoute from './components/ProtectedRoute'
import ComingSoon from './components/ComingSoon'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import { FaUsers, FaGraduationCap, FaWallet, FaArrowRight, FaStar } from 'react-icons/fa'
import ResetPassword from './pages/ResetPassword'
import Signup from './pages/Signup'
import SchoolRegistration from './pages/SchoolRegistration'
import SchoolAdminInvitation from './pages/SchoolAdminInvitation'
import SchoolAdminRequests from './pages/SchoolAdminRequests'
import Dashboard from './pages/Dashboard'
import AILearningPage from './pages/academics/ai-learning/AILearningPage'
import UploadQuestionPage from './pages/academics/ai-learning/UploadQuestionPage'
import PracticePage from './pages/academics/ai-learning/PracticePage'
import StudyPlanPage from './pages/academics/ai-learning/StudyPlanPage'
import AnalyticsPage from './pages/academics/analytics/AnalyticsPage'
import BrainAssistant from './components/BrainAssistant'
import { AnalyticsProvider } from './context/academics/analytics/AnalyticsContext'
import { RubricProvider } from './context/academics/analytics/RubricContext'
import { SchoolProvider } from './context/academics/analytics/SchoolContext'
import AdminDashboard from './pages/administration/AdminDashboard'
import AcademicDashboard from './pages/academics/AcademicDashboard'
import BoardPortal from './pages/BoardPortal'
import NonTeachingPortal from './pages/NonTeachingPortal'
import CompanyLayout from './layouts/CompanyLayout'
import Overview from './pages/company/Overview'
import Schools from './pages/company/Schools'
import SchoolDetail from './pages/company/SchoolDetail'
import SchoolRequests from './pages/company/SchoolRequests'
import PlansBilling from './pages/company/PlansBilling'
import Support from './pages/company/Support'
import SystemFlags from './pages/company/SystemFlags'
import TeamAudit from './pages/company/TeamAudit'
import CompanyLogin from './pages/company/CompanyLogin'
import CompanyEnroll from './pages/company/CompanyEnroll'
import CompanyAccess from './pages/company/CompanyAccess'

const features = [
  {
    icon: <FaUsers size={24} />,
    title: 'Administration',
    desc: 'Manage students, staff, and school operations in one place.',
    path: '/administration',
  },
  {
    icon: <FaGraduationCap size={24} />,
    title: 'Academics',
    desc: 'Support teaching, learning, assessments, and student progress.',
    path: '/academics',
  },
  {
    icon: <FaWallet size={24} />,
    title: 'Finance',
    desc: 'Track school fees, invoices, and payments with ease.',
    status: 'Coming soon',
  },
]

function TimetableAccess() {
  const { user } = useAuth()
  const role = String(user?.role || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
  return role === 'teacher' ? <TeacherTimetablePage /> : <TimetableShell />
}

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
                <button className="btn-outline" onClick={() => navigate('/dashboard')}>
                  Dashboard
                </button>
                <button
                  className="btn-primary"
                  onClick={async () => {
                    await logout()
                    navigate('/')
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button className="btn-outline" onClick={() => navigate('/login')}>
                  Login
                </button>
                <button className="btn-primary" onClick={() => navigate('/login')}>
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <main>
        <section className="hero">
          <div className="hero-inner">
            <span className="badge">
              {' '}
              <FaStar /> Trusted by 500+ Schools
            </span>
            <h1>
              INNOVATING TODAY.
              <br />
              <span className="green-text">ENGINEERING TOMORROW.</span>
            </h1>
            <p>
              CEREVYON is a smart school management platform for students, teachers and parents —
              shaping the future of education through technology.
            </p>
            <div className="hero-btns">
              <button className="btn-primary big" onClick={() => navigate('/login')}>
                Explore Our Solutions <FaArrowRight />
              </button>
              <button className="btn-white big">Book a Demo</button>
            </div>
            <div className="stats">
              <div>
                <b>500+</b>
                <span>Schools</span>
              </div>
              <div>
                <b>120k+</b>
                <span>Students</span>
              </div>
              <div>
                <b>99.9%</b>
                <span>Uptime</span>
              </div>
              <div>
                <b>
                  4.9 <FaStar style={{ color: 'var(--warning-strong)', fontSize: 14 }} />
                </b>
                <span>Rating</span>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="features" id="features">
          <h2>
            Everything Your School Needs. <span className="green-text">In One Place.</span>
          </h2>
          <p className="section-sub">Simple, powerful tools for modern schools.</p>
          <div className="grid">
            {features.map((f) => (
              <div className="card" key={f.title}>
                <div className="card-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                {f.status ? (
                  <span className="card-status">{f.status}</span>
                ) : (
                  <Link to={f.path}>
                    Learn more <FaArrowRight size={12} />
                  </Link>
                )}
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
            <div>
              <strong>CEREVYON</strong>
              <small>TECHNOLOGIES</small>
            </div>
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
            {connectionStatus === 'configuration-needed' &&
              'Backend connected · Supabase needs configuration'}
            {connectionStatus === 'unavailable' && 'Backend unavailable'}
          </p>
        </div>
        <div className="copyright">© 2026 CEREVYON TECHNOLOGIES. All rights reserved.</div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ConfirmProvider>
          <SchoolProvider>
            <RubricProvider>
              <AnalyticsProvider>
                <BrowserRouter>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <Dashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/administration/*"
                      element={
                        <ProtectedRoute allowedRoles={['school_admin']}>
                          <AdminDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/signup" element={<Signup />} />
                    <Route
                      path="/registration"
                      element={
                        <ProtectedRoute allowedRoles={['teacher', 'parent', 'student']}>
                          <SchoolRegistration />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/board"
                      element={
                        <ProtectedRoute allowedRoles={['board_member']}>
                          <BoardPortal />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/staff-portal"
                      element={
                        <ProtectedRoute allowedRoles={['non_teaching']}>
                          <NonTeachingPortal />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/school-admin/invitation" element={<SchoolAdminInvitation />} />
                    <Route
                      path="/school-admin/requests"
                      element={
                        <ProtectedRoute allowedRoles={['school_admin']}>
                          <SchoolAdminRequests />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/company/login" element={<CompanyLogin />} />
                    <Route path="/company/enroll" element={<CompanyEnroll />} />
                    <Route path="/company/access" element={<CompanyAccess />} />
                    <Route
                      path="/academics"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <AcademicDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/ai-learning"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <AILearningPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/ai-learning/upload"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <UploadQuestionPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/ai-learning/practice"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <PracticePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/ai-learning/study-plan"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <StudyPlanPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/finance"
                      element={
                        <ProtectedRoute allowedRoles={['school_admin']}>
                          <ComingSoon />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/company" element={<CompanyLayout />}>
                      <Route index element={<Overview />} />
                      <Route path="schools" element={<Schools />} />
                      <Route path="schools/:id" element={<SchoolDetail />} />
                      <Route path="requests" element={<SchoolRequests />} />
                      <Route path="billing" element={<PlansBilling />} />
                      <Route path="support" element={<Support />} />
                      <Route path="system" element={<SystemFlags />} />
                      <Route path="team" element={<TeamAudit />} />
                    </Route>
                    <Route
                      path="/academics/learning"
                      element={
                        <ProtectedRoute
                          allowedRoles={['school_admin', 'teacher', 'parent', 'student']}
                        >
                          <ComingSoon
                            title="STUDENT LEARNING"
                            desc="Personalized learning tools and student progress."
                          />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/analytics"
                      element={
                        <ProtectedRoute allowedRoles={['school_admin', 'teacher']}>
                          <AnalyticsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/timetable"
                      element={
                        <ProtectedRoute allowedRoles={['school_admin', 'teacher']}>
                          <TimetableAccess />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/academics/attendance"
                      element={
                        <ProtectedRoute allowedRoles={['school_admin']}>
                          <ComingSoon
                            title="ATTENDANCE"
                            desc="Attendance tracking and reporting."
                          />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                  <BrainAssistant />
                </BrowserRouter>
              </AnalyticsProvider>
            </RubricProvider>
          </SchoolProvider>
        </ConfirmProvider>
      </ToastProvider>
    </AuthProvider>
  )
}
