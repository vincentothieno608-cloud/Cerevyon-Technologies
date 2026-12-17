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
  useEffect(() => {
    getOverview()
      .then(setD)
      .catch(() =>
        setD({
          kpis: { schools: 12, subs: 10, learners: 8412, newMonth: 3, tickets: 4 },
          chart: [1, 2, 1, 3, 2, 1, 2, 1, 3, 2, 1, 3],
          activity: [
            'New school: Lakeview joined (Standard)',
            'M-Pesa QK7X9AB2LM recorded — Eagle Crest',
            'Ticket opened — Hilltop: payment pending',
          ],
        }),
      )
  }, [])
  return (
    <div>
      <h2>Overview</h2>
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
