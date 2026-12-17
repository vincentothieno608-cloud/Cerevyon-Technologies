import React, { useEffect, useState } from 'react'
import SchoolTable from '../../components/company/SchoolTable'
import OnboardSchoolForm from '../../components/company/OnboardSchoolForm'
import BulkUpload from '../../components/company/BulkUpload'
import { getSchools, createSchool, createSchoolsBulk } from '../../services/companyService'
import { useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '../../context/ToastContext'
export default function Schools() {
  const toast = useToast()
  const [schools, setSchools] = useState([])
  const [q, setQ] = useState('')
  const [plan, setPlan] = useState('')
  const [status, setStatus] = useState('')
  const [showOnboard, setShowOnboard] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [loadError, setLoadError] = useState('')
  const load = () =>
    getSchools()
      .then((items) => {
        setSchools(items)
        setLoadError('')
      })
      .catch((error) => {
        setLoadError(error.message || 'Unable to load schools.')
        setSchools([])
      })
  useEffect(() => {
    load()
  }, [])
  const nav = useNavigate()
  const location = useLocation()
  useEffect(() => {
    if (location.state?.openOnboard) {
      setShowOnboard(true)
      nav(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, nav])
  const filtered = schools.filter(
    (s) =>
      (!q || (s.name + s.county + s.code).toLowerCase().includes(q.toLowerCase())) &&
      (!plan || s.plan === plan) &&
      (!status || s.status === status),
  )
  const onCreate = async (p) => {
    const created = await createSchool(p)
    setSchools((prev) => [created, ...prev.filter((s) => s.id !== created.id)])
    setQ('')
    setPlan('')
    setStatus('')
    setShowOnboard(false)
    setLoadError('')
    if (created.invitation_sent) {
      toast.success(
        `School created with code ${created.code}. An invitation email was sent to ${p.adminEmail}.`,
      )
    } else {
      toast.error(
        `School created with code ${created.code}, but the School Admin invitation failed: ${created.invitation_error}`,
      )
    }
  }
  return (
    <div>
      <div className="flex-between">
        <h2>Schools</h2>
        <div className="flex">
          <button className="btn" onClick={() => setShowOnboard(true)}>
            + Onboard school
          </button>
          <button className="btn ghost" onClick={() => setShowBulk((v) => !v)}>
            Bulk upload
          </button>
        </div>
      </div>
      {loadError && (
        <div className="auth-error" role="alert">
          {loadError}
        </div>
      )}
      <div className="card">
        <div className="flex">
          <input
            placeholder="Search school / county / code"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="">All plans</option>
            <option>Standard</option>
            <option>Premium</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All status</option>
            <option>Active</option>
            <option>Suspended</option>
          </select>
        </div>
        <SchoolTable schools={filtered} onManage={(s) => nav(`/company/schools/${s.id}`)} />
      </div>
      {showOnboard && (
        <OnboardSchoolForm onClose={() => setShowOnboard(false)} onCreate={onCreate} />
      )}
      {showBulk && (
        <BulkUpload
          onCreated={async (list) => {
            try {
              const created = await createSchoolsBulk(list)
              setSchools((prev) => [...created, ...prev])
              const failedInvites = created.filter((school) => !school.invitation_sent)
              setLoadError(
                failedInvites.length
                  ? `${failedInvites.length} school(s) were created without a successful invitation email. Check each school record and contact support before retrying.`
                  : '',
              )
              setShowBulk(false)
            } catch (error) {
              setLoadError(error.message || 'Bulk school creation failed.')
            }
          }}
        />
      )}
    </div>
  )
}
