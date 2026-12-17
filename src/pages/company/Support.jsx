import React, { useEffect, useState } from 'react'
import { getSupportTickets, updateSupportTicket } from '../../services/companyService'
import { useToast } from '../../context/ToastContext'
export default function Support() {
  const toast = useToast()
  const [f, setF] = useState('')
  const tickets = [
    {
      school: 'Eagle Crest Senior School',
      issue: 'Report card not loading for Grade 11',
      priority: 'High',
      status: 'Open',
    },
    {
      school: 'Riverside Senior School',
      issue: 'Cannot add new stream',
      priority: 'Medium',
      status: 'In Progress',
    },
    {
      school: 'Lakeview Senior School',
      issue: 'WhatsApp template question',
      priority: 'Low',
      status: 'Resolved',
    },
  ]
  const [items, setItems] = useState(tickets)
  useEffect(() => {
    getSupportTickets()
      .then((rows) =>
        setItems(
          rows?.length
            ? rows.map((t) => ({
                ...t,
                school: t.schools?.name || t.school || 'Unknown school',
                issue: t.issue || t.subject || 'No details',
              }))
            : tickets,
        ),
      )
      .catch(() => setItems(tickets))
  }, [])
  const updateStatus = async (t, status) => {
    try {
      await updateSupportTicket(t.id, { status })
      setItems((prev) => prev.map((x) => (x.id === t.id ? { ...x, status } : x)))
    } catch (e) {
      toast.error(e.message || 'Could not update ticket')
    }
  }
  return (
    <div>
      <h2>Support</h2>
      <div className="card">
        <select value={f} onChange={(e) => setF(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All status</option>
          <option>Open</option>
          <option>In Progress</option>
          <option>Resolved</option>
        </select>
        <table>
          <thead>
            <tr>
              <th>School</th>
              <th>Issue</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items
              .filter((t) => !f || t.status === f)
              .map((t, i) => (
                <tr key={t.id || i}>
                  <td>{t.school}</td>
                  <td>{t.issue}</td>
                  <td>{t.priority}</td>
                  <td>{t.status}</td>
                  <td>
                    {t.status !== 'Resolved' && (
                      <select
                        value={t.status}
                        onChange={(e) => updateStatus(t, e.target.value)}
                        style={{ minWidth: 140 }}
                      >
                        <option>Open</option>
                        <option>In Progress</option>
                        <option>Resolved</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
