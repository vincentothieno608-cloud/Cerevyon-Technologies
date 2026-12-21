import React, { useEffect, useState } from 'react'
import KpiCard from '../../components/company/KpiCard'
import BarChart from '../../components/company/BarChart'
import { getOverview } from '../../services/companyService'
export default function Overview() {
  const [d, setD] = useState({
    kpis: { schools: 0, subs: 0, learners: 0, newMonth: 0, tickets: 0 },
    chart: [],
    activity: [],
  })
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getOverview()
      .then((data) => {
        if (active) setD(data)
      })
      .catch((e) => {
        // Real data only: never fall back to demo figures. Show the error.
        if (active) setError(e.message || 'Could not load the overview.')
      })
    return () => {
      active = false
    }
  }, [])
  return (
    <div>
      <h2>Overview</h2>
      {error ? <p className="err" role="alert">{error}</p> : null}
      <div className="grid5">
        <KpiCard label="Schools" value={d.kpis.schools} />
        <KpiCard label="Active subscriptions" value={d.kpis.subs} />
        <KpiCard label="Learners on platform" value={d.kpis.learners} />
        <KpiCard label="New this month" value={d.kpis.newMonth} />
        <KpiCard label="Open tickets" value={d.kpis.tickets} />
      </div>
      <BarChart data={d.chart} />
      <div className="card">
        <h3>Recent activity</h3>
        <ul>
          {d.activity.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
