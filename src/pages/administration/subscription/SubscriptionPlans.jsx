// Subscription & Plans — Administration tab for School Admins.
// Shows: the school's current plan/subscription, the platform rate card,
// payment history (M-Pesa transactions) and a support-ticket desk.
// All data is strictly this school's own (database RLS enforces isolation).
import React, { useEffect, useState } from 'react'
import {
  FaCreditCard,
  FaHistory,
  FaLifeRing,
  FaPaperPlane,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaMobileAlt,
} from 'react-icons/fa'
import { supabase } from '../../../services/supabaseClient'
import './subscription.css'

const STATUS_ICONS = {
  Paid: <FaCheckCircle />,
  Pending: <FaClock />,
  Overdue: <FaExclamationTriangle />,
  Confirmed: <FaCheckCircle />,
  Failed: <FaExclamationTriangle />,
  Refunded: <FaHistory />,
  'In Progress': <FaClock />,
  Open: <FaClock />,
  Resolved: <FaCheckCircle />,
}

function statusClass(status) {
  if (['Paid', 'Confirmed', 'Resolved'].includes(status)) return 'sp-status-ok'
  if (['Pending', 'Open', 'In Progress'].includes(status)) return 'sp-status-pending'
  if (['Overdue', 'Failed'].includes(status)) return 'sp-status-bad'
  return ''
}

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return String(value)
  }
}

export default function SubscriptionPlans({ school }) {
  const [subscription, setSubscription] = useState(null)
  const [payments, setPayments] = useState([])
  const [pricing, setPricing] = useState(null)
  const [tickets, setTickets] = useState([])
  const [ticketForm, setTicketForm] = useState({ issue: '', priority: 'Medium' })
  const [ticketMsg, setTicketMsg] = useState('')
  const [ticketError, setTicketError] = useState('')
  const [sending, setSending] = useState(false)
  const [payForm, setPayForm] = useState({ code: '', amount: '', phone: '', method: 'Manual' })
  const [payMsg, setPayMsg] = useState('')
  const [payError, setPayError] = useState('')
  const [paySending, setPaySending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!school?.id) return
      setLoading(true)
      setError('')
      try {
        const [subRes, payRes, priceRes, tickRes] = await Promise.all([
          supabase
            .from('subscriptions')
            .select('*')
            .eq('school_id', school.id)
            .order('created_at', { ascending: false })
            .limit(1),
          supabase
            .from('mpesa_transactions')
            .select('*')
            .eq('school_id', school.id)
            .order('created_at', { ascending: false })
            .limit(10),
          supabase
            .from('pricing_settings')
            .select(
              'rate, effective_from, payment_phone, payment_name, payment_note, till_number, paybill_number, paybill_account_note',
            )
            .order('effective_from', { ascending: false })
            .limit(1),
          supabase
            .from('support_tickets')
            .select('*')
            .eq('school_id', school.id)
            .order('created_at', { ascending: false })
            .limit(10),
        ])
        if (!active) return
        const firstError = subRes.error || payRes.error || priceRes.error || tickRes.error
        if (firstError) throw firstError
        setSubscription((subRes.data || [])[0] || null)
        setPayments(payRes.data || [])
        setPricing((priceRes.data || [])[0] || null)
        setTickets(tickRes.data || [])
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load subscription information.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [school?.id])

  async function reloadPayments() {
    const { data, error: payLoadError } = await supabase
      .from('mpesa_transactions')
      .select('*')
      .eq('school_id', school.id)
      .order('created_at', { ascending: false })
      .limit(10)
    if (!payLoadError) setPayments(data || [])
  }

  // Report an M-Pesa payment sent to CEREVYON's phone (no paybill yet).
  // The transaction is saved as Pending; company staff verify it against the
  // M-Pesa message and confirm it - then the subscription activates.
  async function submitPayment(event) {
    event.preventDefault()
    setPayError('')
    setPayMsg('')
    const code = payForm.code.trim().toUpperCase()
    if (!/^[A-Z0-9]{10}$/.test(code)) {
      setPayError('Enter the 10-character M-Pesa code from the confirmation SMS.')
      return
    }
    const amount = parseInt(payForm.amount || '0', 10)
    if (!amount || amount <= 0) {
      setPayError('Enter the amount you sent (whole shillings).')
      return
    }
    setPaySending(true)
    try {
      const { error: insertError } = await supabase.from('mpesa_transactions').insert({
        school_id: school.id,
        school_name: school.name,
        code,
        amount,
        method: payForm.method,
        status: 'Pending',
        phone: payForm.phone.trim() || null,
      })
      if (insertError) throw insertError
      setPayMsg(
        'Payment reported. CEREVYON will verify it against the M-Pesa message and confirm it — your subscription activates once confirmed.',
      )
      setPayForm({ code: '', amount: '', phone: '', method: 'Manual' })
      await reloadPayments()
    } catch (sendError) {
      setPayError(sendError.message || 'Could not report the payment. Please try again.')
    } finally {
      setPaySending(false)
    }
  }

  async function reloadTickets() {
    const { data, error: ticketLoadError } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('school_id', school.id)
      .order('created_at', { ascending: false })
      .limit(10)
    if (!ticketLoadError) setTickets(data || [])
  }

  async function submitTicket(event) {
    event.preventDefault()
    const issue = ticketForm.issue.trim()
    if (issue.length < 5) {
      setTicketError('Please describe the issue (at least 5 characters).')
      return
    }
    setSending(true)
    setTicketError('')
    setTicketMsg('')
    try {
      const { error: insertError } = await supabase.from('support_tickets').insert({
        school_id: school.id,
        school_name: school.name,
        issue,
        priority: ticketForm.priority,
      })
      if (insertError) throw insertError
      setTicketForm({ issue: '', priority: 'Medium' })
      setTicketMsg('Ticket sent to CEREVYON support. We will respond soon.')
      await reloadTickets()
    } catch (sendError) {
      setTicketError(sendError.message || 'Could not send the ticket. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (loading) return <div className="admin-loading">Loading subscription...</div>
  if (error) return <div className="admin-error">{error}</div>

  const planName = subscription?.plan || school?.plan || 'Standard'
  const subStatus = subscription?.status || school?.subscription_status || 'Pending'

  // Every payment channel CEREVYON has configured (phone / till / paybill).
  const paymentChannels = []
  if (pricing?.payment_phone)
    paymentChannels.push({ label: 'Phone (M-Pesa)', value: pricing.payment_phone, method: 'Manual' })
  if (pricing?.till_number)
    paymentChannels.push({ label: 'Till', value: pricing.till_number, method: 'Till' })
  if (pricing?.paybill_number)
    paymentChannels.push({
      label: 'Paybill',
      value:
        pricing.paybill_number +
        (pricing.paybill_account_note ? ` — ${pricing.paybill_account_note}` : ''),
      method: 'Paybill',
    })

  return (
    <div className="sp-page">
      <div className="sp-grid">
        {/* ---------- CURRENT PLAN ---------- */}
        <section className="sp-card">
          <h2>
            <FaCreditCard /> Your subscription
          </h2>
          <div className="sp-plan-name">{planName}</div>
          <div className={`sp-status ${statusClass(subStatus)}`}>
            {STATUS_ICONS[subStatus] || null} {subStatus}
          </div>
          <dl className="sp-details">
            <div>
              <dt>School</dt>
              <dd>
                {school?.name} ({school?.code})
              </dd>
            </div>
            {subscription?.due_date ? (
              <div>
                <dt>Next due date</dt>
                <dd>{formatDate(subscription.due_date)}</dd>
              </div>
            ) : null}
            <div>
              <dt>Account status</dt>
              <dd>{school?.subscription_status || '—'}</dd>
            </div>
          </dl>
          <p className="sp-note">
            Plan upgrades and billing are handled by CEREVYON. Use the support desk below to
            request a change.
          </p>
        </section>

        {/* ---------- RATE CARD ---------- */}
        <section className="sp-card">
          <h2>
            <FaCheckCircle /> Platform rate card
          </h2>
          {pricing ? (
            <div className="sp-rate">
              <span className="sp-rate-value">KES {pricing.rate}</span>
              <span className="sp-rate-note">per learner · effective {formatDate(pricing.effective_from)}</span>
            </div>
          ) : (
            <p className="sp-note">No rate card published yet.</p>
          )}
          <p className="sp-note">
            The Standard plan covers everything your school needs. Contact CEREVYON support to
            discuss the Premium plan or special arrangements.
          </p>
        </section>
      </div>

      {/* ---------- PAY VIA M-PESA (PHONE) ---------- */}
      <section className="sp-card">
        <h2>
          <FaMobileAlt /> Pay via M-Pesa
        </h2>
        {paymentChannels.length === 0 ? (
          <p className="sp-note">CEREVYON has not published a payment channel yet.</p>
        ) : (
          <>
            <p className="sp-note" style={{ marginTop: 0 }}>
              Send your subscription payment via any channel below:
            </p>
            {paymentChannels.map((channel) => (
              <div key={channel.method} className="sp-channel">
                <span>{channel.label}</span>
                <b>{channel.value}</b>
              </div>
            ))}
            <p className="sp-note">
              {pricing?.payment_name || 'CEREVYON Technologies'}
              {pricing?.payment_note ? ` — ${pricing.payment_note}` : ''}
            </p>
            <p className="sp-note">
              Use your school code ({school?.code || '—'}) as the M-Pesa reference. Amount: per
              your active learner count at the current rate.
            </p>
          </>
        )}
        <form className="sp-ticket-form" onSubmit={submitPayment}>
          <label htmlFor="sp-pay-method">I paid via</label>
          <select
            id="sp-pay-method"
            value={payForm.method}
            onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
          >
            {paymentChannels.map((channel) => (
              <option key={channel.method} value={channel.method}>
                {channel.label}
              </option>
            ))}
          </select>
          <label htmlFor="sp-pay-code">M-Pesa code (from the confirmation SMS)</label>
          <input
            id="sp-pay-code"
            value={payForm.code}
            onChange={(e) => setPayForm({ ...payForm, code: e.target.value.toUpperCase() })}
            placeholder="e.g. QK7X9AB2LM"
            maxLength={10}
          />
          <label htmlFor="sp-pay-amount">Amount sent (KES)</label>
          <input
            id="sp-pay-amount"
            type="number"
            min="1"
            step="1"
            value={payForm.amount}
            onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
            placeholder="e.g. 24000"
          />
          <label htmlFor="sp-pay-phone">Phone you paid from (optional)</label>
          <input
            id="sp-pay-phone"
            value={payForm.phone}
            onChange={(e) => setPayForm({ ...payForm, phone: e.target.value })}
            placeholder="0712345678"
          />
          <div className="sp-ticket-row">
            <button type="submit" disabled={paySending || paymentChannels.length === 0}>
              <FaPaperPlane /> {paySending ? 'Reporting...' : 'Report payment'}
            </button>
          </div>
        </form>
        {payMsg ? <div className="sp-ok">{payMsg}</div> : null}
        {payError ? <div className="admin-error">{payError}</div> : null}
      </section>

      {/* ---------- PAYMENT HISTORY ---------- */}
      <section className="sp-card">
        <h2>
          <FaHistory /> Payment history
        </h2>
        {payments.length === 0 ? (
          <p className="sp-note">No payments recorded yet.</p>
        ) : (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Code</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.created_at)}</td>
                    <td>{payment.code}</td>
                    <td>{payment.method}</td>
                    <td>KES {payment.amount}</td>
                    <td>
                      <span className={`sp-status ${statusClass(payment.status)}`}>
                        {STATUS_ICONS[payment.status] || null} {payment.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ---------- SUPPORT DESK ---------- */}
      <section className="sp-card">
        <h2>
          <FaLifeRing /> Support
        </h2>
        {ticketMsg ? <div className="sp-ok">{ticketMsg}</div> : null}
        {ticketError ? <div className="admin-error">{ticketError}</div> : null}
        <form className="sp-ticket-form" onSubmit={submitTicket}>
          <textarea
            placeholder="Describe your issue or request..."
            value={ticketForm.issue}
            onChange={(event) =>
              setTicketForm({ ...ticketForm, issue: event.target.value })
            }
            rows={3}
          />
          <div className="sp-ticket-row">
            <select
              value={ticketForm.priority}
              onChange={(event) =>
                setTicketForm({ ...ticketForm, priority: event.target.value })
              }
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
            <button type="submit" disabled={sending}>
              <FaPaperPlane /> {sending ? 'Sending...' : 'Send to support'}
            </button>
          </div>
        </form>
        {tickets.length > 0 ? (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Issue</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>{formatDate(ticket.created_at)}</td>
                    <td>{ticket.issue}</td>
                    <td>{ticket.priority}</td>
                    <td>
                      <span className={`sp-status ${statusClass(ticket.status)}`}>
                        {STATUS_ICONS[ticket.status] || null} {ticket.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="sp-note">No support tickets yet.</p>
        )}
      </section>
    </div>
  )
}