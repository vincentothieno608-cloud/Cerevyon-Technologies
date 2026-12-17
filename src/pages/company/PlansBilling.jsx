import React, { useEffect, useState } from 'react'
import PlansPricing from './PlansPricing'
import MpesaSection from '../../components/company/MpesaSection'
import RecordMpesaForm from '../../components/company/RecordMpesaForm'
import { getSubscriptions } from '../../services/companyService'
import { useAuth } from '../../context/AuthContext'
export default function PlansBilling() {
  const { user } = useAuth()
  const canManageBilling = ['Finance', 'Super Admin'].includes(user?.companyRole)
  const [tab, setTab] = useState('pricing')
  const [mpesaRefresh, setMpesaRefresh] = useState(0)
  const [subscriptions, setSubscriptions] = useState([])
  const [subscriptionError, setSubscriptionError] = useState('')
  useEffect(() => {
    if (tab === 'subs') {
      setSubscriptionError('')
      getSubscriptions()
        .then((rows) => {
          setSubscriptions(
            (rows || []).map((r) => ({
              school: r.schools?.name || r.school || 'Unknown school',
              learners: r.learners || 0,
              total: r.total || r.amount || 0,
              due: r.due_date || r.due || '',
              status: r.status || 'Pending',
            })),
          )
        })
        .catch((e) => setSubscriptionError(e.message || 'Could not load subscriptions.'))
    }
  }, [tab])
  return (
    <div>
      <h2>Plans & Billing</h2>
      <div className="flex">
        <button
          className={tab === 'pricing' ? 'btn' : 'btn ghost'}
          onClick={() => setTab('pricing')}
        >
          Pricing Settings
        </button>
        {canManageBilling && (
          <>
            <button className={tab === 'subs' ? 'btn' : 'btn ghost'} onClick={() => setTab('subs')}>
              Subscriptions Due
            </button>
            <button
              className={tab === 'mpesa' ? 'btn' : 'btn ghost'}
              onClick={() => setTab('mpesa')}
            >
              M-Pesa
            </button>
          </>
        )}
      </div>
      {tab === 'pricing' && <PlansPricing />}
      {tab === 'subs' && (
        <div className="card">
          <h3>Subscriptions due</h3>
          {subscriptionError && (
            <p className="err" role="alert">
              {subscriptionError}
            </p>
          )}
          {subscriptions.length ? (
            <table>
              <thead>
                <tr>
                  <th>School</th>
                  <th>Learners</th>
                  <th>Total / term</th>
                  <th>Due</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((r, i) => (
                  <tr key={i}>
                    <td>{r.school}</td>
                    <td>{r.learners}</td>
                    <td>KES {Number(r.total || 0).toLocaleString()}</td>
                    <td>{r.due}</td>
                    <td>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            !subscriptionError && <p className="muted">No subscriptions found.</p>
          )}
        </div>
      )}
      {tab === 'mpesa' && (
        <>
          <RecordMpesaForm onCreated={() => setMpesaRefresh((key) => key + 1)} />
          <MpesaSection refreshKey={mpesaRefresh} />
        </>
      )}
    </div>
  )
}
