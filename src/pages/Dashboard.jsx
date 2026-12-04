// Dashboard.jsx — Shows the features the CEREVYON platform has
// Same light-green system, react-icons only, responsive
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiLogOut, FiArrowRight, FiCheck, FiKey } from "react-icons/fi";
import {
  FaUsers, FaBrain, FaCalendarCheck, FaWallet,
  FaClipboardList, FaBookOpen, FaBus, FaComments,
  FaChartLine, FaShieldAlt, FaBell, FaGraduationCap,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import * as authService from "../services/authService";
import "./Dashboard.css";

const ALL_FEATURES = [
  { icon: <FaUsers />, title: "Student Management", desc: "Admissions, profiles, and records in one place.", tag: "Core", status: "Live", color: "#16a34a", path: "/administration" },
  { icon: <FaBrain />, title: "Artificial Intelligence", desc: "AI insights, auto-grading and smart predictions.", tag: "AI", status: "Live", color: "#7c3aed", path: "/academics/ai-learning" },
  { icon: <FaCalendarCheck />, title: "Attendance & Timetable", desc: "Smart scheduling and QR attendance in seconds.", tag: "Core", status: "Live", color: "#2563eb" },
  { icon: <FaWallet />, title: "Fees & Finance", desc: "Fee tracking, invoices and payments made easy.", tag: "Core", status: "Live", color: "#d97706" },
  { icon: <FaClipboardList />, title: "Exams & Results", desc: "Create exams, grade, and publish results instantly.", tag: "Academics", status: "Live", color: "#dc2626" },
  { icon: <FaBookOpen />, title: "Library", desc: "Borrow, return and track books for every student.", tag: "Academics", status: "Live", color: "#0891b2" },
  { icon: <FaBus />, title: "Transport", desc: "Bus routes, drivers and live student pickup tracking.", tag: "School", status: "Coming soon", color: "#9333ea" },
  { icon: <FaComments />, title: "Parent Communication", desc: "Messages, announcements and alerts to parents.", tag: "School", status: "Live", color: "#059669" },
  { icon: <FaChartLine />, title: "Reports & Analytics", desc: "Attendance, performance and finance reports.", tag: "AI", status: "Live", color: "#4f46e5", path: "/academics/analytics" },
  { icon: <FaShieldAlt />, title: "Security & Roles", desc: "Student, Teacher, Parent and Admin roles with permissions.", tag: "Core", status: "Live", color: "#0f766e" },
];

const FILTERS = ["All", "Core", "AI", "Academics", "School"];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [passkeyError, setPasskeyError] = useState("");
  const [passkeySuccess, setPasskeySuccess] = useState("");

  const role = user?.role || "student";
  const name = user?.name || user?.email?.split("@")[0] || "User";

  const filtered = ALL_FEATURES.filter((f) => {
    const matchesFilter = filter === "All" || f.tag === filter;
    const matchesSearch = (f.title + f.desc).toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
  }

  async function handleAddPasskey() {
    setPasskeyError("");
    setPasskeySuccess("");
    setPasskeyLoading(true);
    try {
      const passkey = await authService.registerPasskey();
      setPasskeySuccess(`Passkey added${passkey.friendly_name ? `: ${passkey.friendly_name}` : ""}.`);
    } catch (error) {
      setPasskeyError(error instanceof Error ? error.message : "Could not add a passkey.");
    } finally {
      setPasskeyLoading(false);
    }
  }

  return (
    <div className="dash">
      {/* TOP BAR */}
      <header className="dash-top">
        <div className="dash-brand">
          <span className="dash-logo"><FaGraduationCap /></span>
          <div><strong>CEREVYON</strong><small>TECHNOLOGIES</small></div>
        </div>
        <div className="dash-search">
          <FiSearch />
          <input placeholder="Search features..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="dash-user">
          <button className="dash-bell"><FaBell /><span className="dot" /></button>
          <div className="dash-avatar">{name.charAt(0).toUpperCase()}</div>
          <div className="dash-user-text"><strong>{name}</strong><small>{role}</small></div>
          <button className="dash-logout" onClick={handleLogout}><FiLogOut /> Logout</button>
        </div>
      </header>

      <main className="dash-main">
        {/* WELCOME */}
        <section className="dash-welcome">
          <div>
            <span className="dash-role">{role} Dashboard</span>
            <h1>Welcome back, {name}</h1>
            <p>Here are all the features your CEREVYON platform has. Explore them below.</p>
          </div>
          <div className="dash-welcome-stats">
            <div><b>{ALL_FEATURES.length}</b><span>Features</span></div>
            <div><b>9</b><span>Live now</span></div>
            <div><b>1</b><span>Coming soon</span></div>
          </div>
        </section>

        <section className="dash-security" aria-labelledby="passkey-title">
          <div className="dash-security-icon"><FiKey /></div>
          <div className="dash-security-copy">
            <h2 id="passkey-title">Set up a passkey</h2>
            <p>Sign in securely with your device biometrics, screen lock, or a security key.</p>
            {passkeyError && <p className="dash-security-error" role="alert">{passkeyError}</p>}
            {passkeySuccess && <p className="dash-security-success" role="status">{passkeySuccess}</p>}
          </div>
          <button className="dash-security-button" onClick={handleAddPasskey} disabled={passkeyLoading}>
            {passkeyLoading ? "Setting up..." : "Add passkey"}
          </button>
        </section>

        {/* QUICK STATS */}
        <section className="dash-stats">
          <div><FaUsers /><div><b>500+</b><span>Schools</span></div></div>
          <div><FaGraduationCap /><div><b>120k+</b><span>Students</span></div></div>
          <div><FaCalendarCheck /><div><b>98%</b><span>Attendance</span></div></div>
          <div><FaWallet /><div><b>99.9%</b><span>Uptime</span></div></div>
        </section>

        {/* FILTERS */}
        <div className="dash-filters">
          {FILTERS.map((f) => (
            <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>

        {/* FEATURES GRID — THE MAIN PART */}
        <h2 className="dash-section-title">Platform Features <span>({filtered.length})</span></h2>
        {filtered.length === 0 ? (
          <p className="dash-empty">No features found for “{search}”. Try another search.</p>
        ) : (
          <div className="dash-grid">
            {filtered.map((f) => (
              <article className="dash-card" key={f.title}>
                <div className="dash-card-top">
                  <span className="dash-card-icon" style={{ background: f.color + "22", color: f.color }}>{f.icon}</span>
                  <span className={`dash-status ${f.status === "Live" ? "live" : "soon"}`}>
                    {f.status === "Live" ? <FiCheck /> : null} {f.status}
                  </span>
                </div>
                <span className="dash-tag">{f.tag}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                <button className="dash-open" onClick={() => f.path && navigate(f.path)}>Open <FiArrowRight /></button>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
