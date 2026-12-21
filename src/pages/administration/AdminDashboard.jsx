import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FaUsers, FaChalkboardTeacher, FaUserFriends, FaSchool, FaLayerGroup } from 'react-icons/fa'
import { getDashboard, getSchool } from '../../services/administrationService'
import StatCard from '../../components/administration/StatCard'
import ActivityFeed from '../../components/administration/ActivityFeed'
import AdminTabs from '../../components/administration/AdminTabs'
import StudentManagement from './students/StudentManagement'
import StaffManagement from './staff/StaffManagement'
import ParentManagement from './parents/ParentManagement'
import ClassesAndStreams from './classes/ClassesAndStreams'
import CommunicationDashboard from './communication/Dashboard'
import BoardManagement from './board/BoardManagement'
import SchoolManagement from './school/SchoolManagement'
import SubscriptionPlans from './subscription/SubscriptionPlans'
import Settings from './settings/Settings'

const TABS = [
  { key: 'students', label: 'Student Management' },
  { key: 'staff', label: 'Staff Management' },
  { key: 'parents', label: 'Parent Management' },
  { key: 'classes', label: 'Classes and Streams' },
  { key: 'communication', label: 'Communication' },
  { key: 'board', label: 'Board' },
  { key: 'school', label: 'School Management' },
  { key: 'subscription', label: 'Subscription & Plans' },
  { key: 'settings', label: 'Settings' },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { '*': tabPath } = useParams()
  const tab = tabPath || 'students'
  const [school, setSchool] = useState(null)
  const [counts, setCounts] = useState({
    students: 0,
    staff: 0,
    parents: 0,
    classes: 0,
    streams: 0,
  })
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    ;(async () => {
      try {
        const [s, d] = await Promise.all([getSchool(), getDashboard()])
        setSchool(s)
        setCounts(d.counts || {})
        setActivity(d.activity || [])
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [])
  if (loading) return <div className="admin-loading">Loading Administration...</div>
  if (error) return <div className="admin-error">{error}</div>
  const effectiveSchool = school
  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>ADMINISTRATION &gt; Dashboard</h1>
          <p>
            {school?.name} ({school?.code}) • {school?.school_settings?.[0]?.term || 'Term 2'}{' '}
            {school?.school_settings?.[0]?.academic_year || '2026'}
          </p>
        </div>
        <div>
          <span className="role-chip">{effectiveSchool.role}</span>
        </div>
      </div>
      <div className="stat-grid">
        <StatCard label="Total Students" value={counts.students} icon={<FaUsers />} />
        <StatCard label="Staff" value={counts.staff} icon={<FaChalkboardTeacher />} />
        <StatCard label="Parents" value={counts.parents} icon={<FaUserFriends />} />
        <StatCard label="Classes" value={counts.classes} icon={<FaSchool />} />
        <StatCard label="Streams" value={counts.streams} icon={<FaLayerGroup />} />
      </div>
      <AdminTabs
        tabs={TABS}
        active={tab}
        onChange={(nextTab) => navigate(`/administration/${nextTab}`)}
      />
      {tab === 'students' && <StudentManagement />}
      {tab === 'staff' && <StaffManagement />}
      {tab === 'parents' && <ParentManagement />}
      {tab === 'classes' && <ClassesAndStreams />}
      {tab === 'communication' && <CommunicationDashboard school={effectiveSchool} />}
      {tab === 'board' && <BoardManagement school={effectiveSchool} />}
      {tab === 'school' && <SchoolManagement school={effectiveSchool} />}
      {tab === 'subscription' && <SubscriptionPlans school={effectiveSchool} />}
      {tab === 'settings' && <Settings school={effectiveSchool} />}
      <h3>Recent Activity (Admins only)</h3>
      <ActivityFeed items={activity} />
      <footer className="admin-footer">Powered by CEREVYON TECHNOLOGIES</footer>
    </div>
  )
}
