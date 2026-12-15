// src/App.jsx
// CEREVYON UNIFIED PLATFORM - one frontend, one PlatformCtx, every module connected.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { FaBars, FaChartLine, FaRobot, FaUsers, FaCalendarAlt, FaBuilding, FaXmark } from 'react-icons/fa6';

// ---------- Platform context ----------
// school, user, counts, analytics, timetable and duties travel together.
const PlatformCtx = createContext(null);
export function usePlatform() { return useContext(PlatformCtx); }

// ---------- API ----------
// Every request carries the account school and role. No school dropdown.
async function apiFetch(path, options) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + (localStorage.getItem('cerevyon_token') || ''),
    'x-school-id': localStorage.getItem('cerevyon_school_id') || '',
    'x-user-role': localStorage.getItem('cerevyon_role') || 'staff'
  };
  const res = await fetch(path, { ...(options || {}), headers });
  if (!res.ok) throw new Error('Request failed: ' + path);
  return res.json();
}

// ---------- Responsive hook ----------
export function useIsMobile(breakpoint) {
  const [mobile, setMobile] = useState(window.innerWidth <= (breakpoint || 860));
  useEffect(function () {
    function onResize() { setMobile(window.innerWidth <= (breakpoint || 860)); }
    window.addEventListener('resize', onResize);
    return function () { window.removeEventListener('resize', onResize); };
  }, [breakpoint]);
  return mobile;
}

function safeList(value) { return Array.isArray(value) ? value : []; }

// ---------- Shared module screens ----------
function Dashboard() {
  const ctx = usePlatform();
  const topMean = ctx.analytics && ctx.analytics.mean ? ctx.analytics.mean : 0;
  return (
    <section>
      <h1>Dashboard</h1>
      <p>Learners come from Administration. Lessons and duties come from Timetable. Top mean comes from Analytics.</p>
      <div className="stat-grid">
        <article><span>Learners</span><strong>{ctx.counts.learners}</strong></article>
        <article><span>Lessons</span><strong>{ctx.timetable.length}</strong></article>
        <article><span>Duties</span><strong>{ctx.duties.length}</strong></article>
        <article><span>Top mean</span><strong>{topMean}</strong></article>
      </div>
      <div className="panel">
        <h2>Today&apos;s duties</h2>
        {ctx.duties.length === 0 ? <p>No duties for this school yet.</p> : ctx.duties.map(function (duty) {
          return <p key={duty.id}>{duty.title} - {duty.teacher_name || 'Unassigned'}</p>;
        })}
      </div>
    </section>
  );
}

function Analytics() {
  const ctx = usePlatform();
  return (
    <section><h1>Analytics</h1>
      <p>Results feed Dashboard rankings and Report Cards. If Analytics is unavailable, this screen shows the fallback.</p>
      <div className="panel"><strong>Mean:</strong> {ctx.analytics ? ctx.analytics.mean : 0} | <strong>Results:</strong> {safeList(ctx.analytics && ctx.analytics.results).length}</div>
    </section>
  );
}

function AiLearning() {
  const ctx = usePlatform();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('Ask a study question to begin.');
  async function ask() {
    try {
      const data = await apiFetch('/api/ai-learning/ask', { method: 'POST', body: JSON.stringify({ question }) });
      setAnswer(data.answer);
    } catch (err) { setAnswer('AI is temporarily unavailable. Use your weekly timetable below.'); }
  }
  return (
    <section><h1>AI Learning</h1>
      <p>No student data is sent to AI. The weekly timetable comes from Timetable, with a fallback when it is unavailable.</p>
      <input value={question} onChange={function (e) { setQuestion(e.target.value); }} placeholder="Ask a study question" />
      <button onClick={ask}>Ask AI</button>
      <p>{answer}</p>
      <div className="panel"><h2>Weekly timetable</h2>
        {ctx.timetable.length === 0 ? <p>Fallback timetable: use your printed class schedule.</p> : ctx.timetable.map(function (entry) { return <p key={entry.id}>{entry.day} - {entry.subject}</p>; })}
      </div>
    </section>
  );
}

function Administration() {
  const ctx = usePlatform();
  return (
    <section><h1>Administration</h1>
      <p>Staff, classes and subjects feed Timetable and Analytics. Billing display uses Company Admin pricing and the learner count.</p>
      <div className="panel"><strong>{ctx.school ? ctx.school.name : 'School'}</strong><p>Learners: {ctx.counts.learners} | Teachers: {ctx.counts.teachers} | Classes: {ctx.counts.classes}</p></div>
    </section>
  );
}

function Timetable() {
  const ctx = usePlatform();
  return (
    <section><h1>Timetable</h1>
      <p>Entries and duties feed AI Learning and Dashboard. Staff created in Administration appears here automatically.</p>
      <div className="panel">{ctx.timetable.length === 0 ? <p>No timetable entries yet.</p> : ctx.timetable.map(function (entry) { return <p key={entry.id}>{entry.day} - {entry.subject} - {entry.class_name || ''}</p>; })}</div>
    </section>
  );
}

function CompanyAdmin() {
  const ctx = usePlatform();
  return (
    <section><h1>Company Admin</h1>
      <p>Pricing feeds the Administration billing display. The school app keeps working if Company Admin is unavailable.</p>
      <div className="panel"><p>Learners: {ctx.counts.learners}</p><p>Billing amount: MAX(10000, learners x rate)</p></div>
    </section>
  );
}

// ---------- Shell ----------
const NAV = [
  { to: '/', label: 'Dashboard', Icon: FaChartLine },
  { to: '/analytics', label: 'Analytics', Icon: FaChartLine },
  { to: '/ai-learning', label: 'AI Learning', Icon: FaRobot },
  { to: '/administration', label: 'Administration', Icon: FaUsers },
  { to: '/timetable', label: 'Timetable', Icon: FaCalendarAlt },
  { to: '/company-admin', label: 'Company Admin', Icon: FaBuilding }
];

function PlatformShell() {
  const isMobile = useIsMobile(860);
  const [drawer, setDrawer] = useState(false);
  const navigate = useNavigate();
  const links = NAV.map(function (item) {
    return <NavLink key={item.to} to={item.to} onClick={function () { setDrawer(false); }}><item.Icon /> {item.label}</NavLink>;
  });
  return (
    <div className="app-shell">
      <header className="topbar">
        {isMobile && <button onClick={function () { setDrawer(true); }} aria-label="Open navigation"><FaBars /></button>}
        <strong>CEREVYON</strong><span>Unified Platform</span>
        <button onClick={function () { navigate('/'); }}>Dashboard</button>
      </header>
      {!isMobile && <aside className="sidebar"><nav>{links}</nav></aside>}
      {isMobile && drawer && (
        <div className="drawer-wrap">
          <button className="overlay" onClick={function () { setDrawer(false); }} aria-label="Close navigation" />
          <aside className="drawer"><button onClick={function () { setDrawer(false); }} aria-label="Close menu"><FaXmark /></button><nav>{links}</nav></aside>
        </div>
      )}
      <main className={isMobile ? 'main mobile' : 'main desktop'}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/ai-learning" element={<AiLearning />} />
          <Route path="/administration" element={<Administration />} />
          <Route path="/timetable" element={<Timetable />} />
          <Route path="/company-admin" element={<CompanyAdmin />} />
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  );
}

// ---------- App ----------
// refresh() fetches every module. .catch(() => null / []) keeps one
// deleted module from breaking the other modules.
export default function App() {
  const [school, setSchool] = useState(null);
  const [user, setUser] = useState(null);
  const [counts, setCounts] = useState({ learners: 0, teachers: 0, classes: 0 });
  const [analytics, setAnalytics] = useState({ results: [], mean: 0 });
  const [timetable, setTimetable] = useState([]);
  const [duties, setDuties] = useState([]);

  async function refresh() {
    const context = await apiFetch('/api/platform/context').catch(function () { return null; });
    if (context) { setSchool(context.school); setUser(context.user); setCounts(context.counts || { learners: 0, teachers: 0, classes: 0 }); }
    const analyticsData = await apiFetch('/api/analytics/overview').catch(function () { return null; });
    setAnalytics(analyticsData || { results: [], mean: 0 });
    const timetableData = await apiFetch('/api/timetable/overview').catch(function () { return null; });
    setTimetable((timetableData && timetableData.entries) || []);
    setDuties((timetableData && timetableData.duties) || []);
  }

  useEffect(function () { refresh(); }, []);
  const value = useMemo(function () { return { school, user, counts, analytics, timetable, duties, refresh }; }, [school, user, counts, analytics, timetable, duties]);
  return (
    <PlatformCtx.Provider value={value}>
      <BrowserRouter><PlatformShell /></BrowserRouter>
    </PlatformCtx.Provider>
  );
}

// ---------- Responsive CSS ----------
// Desktop: fixed sidebar. Tablet + mobile: drawer. Mobile: stacked layout.
// .app-shell { background: #f1faf3; }
// .sidebar { background: #e3f4e8; position: fixed; width: 260px; }
// .topbar, .main.desktop { margin-left: 260px; }
// .main.mobile { margin-left: 0; }
// a, button { color: #2e9e5b; }
// @media (max-width: 860px) { .sidebar { display: none; } .stat-grid { grid-template-columns: 1fr; } }
