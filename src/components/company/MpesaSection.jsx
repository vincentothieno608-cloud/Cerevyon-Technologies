import React, { useEffect, useState } from 'react'
import {
  getMpesaTransactions,
  refundMpesa,
  sendMpesaStk,
  confirmMpesa,
} from '../../services/companyService'
import { getPricing } from '../../services/pricingService'

export default function MpesaSection({ refreshKey = 0 }) {
  const [transactions, setTransactions] = useState([])
  const [paymentInfo, setPaymentInfo] = useState(null)
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [reference, setReference] = useState('')
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    try {
      setTransactions((await getMpesaTransactions()) || [])
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Could not load M-Pesa transactions.')
    }
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  useEffect(() => {
    // Real payment instructions configured by the Super Admin (no demo values).
    getPricing()
      .then(setPaymentInfo)
      .catch(() => setPaymentInfo(null))
  }, [])

  const sendStk = async () => {
    setError('')
    setMessage('')
    const parsedAmount = Number(amount)
    if (
      !/^(\+?254|0)?7\d{8}$/.test(phone.replace(/\s/g, '')) ||
      !Number.isInteger(parsedAmount) ||
      parsedAmount <= 0
    ) {
      setError('Enter a valid Kenyan mobile number and a positive whole-number amount.')
      return
    }
    try {
      const transaction = await sendMpesaStk({
        phone,
        amount: parsedAmount,
        accountReference: reference,
      })
      setMessage(
        `STK transaction ${transaction.code} was added as Pending. Live Daraja push delivery is not configured.`,
      )
      setAmount('')
      await load()
    } catch (requestError) {
      setError(requestError.message || 'Could not create the STK transaction.')
    }
  }

  const refund = async (transaction) => {
    try {
      await refundMpesa(transaction.code)
      await load()
    } catch (requestError) {
      setError(requestError.message || 'Could not refund this transaction.')
    }
  }

  // Confirm a phone-reported (Manual) payment: marks it Confirmed and
  // activates the school's subscription for one term.
  const confirm = async (transaction) => {
    setError('')
    setMessage('')
    try {
      await confirmMpesa(transaction.code)
      setMessage(
        `M-Pesa ${transaction.code} confirmed - the school's subscription is now active for one term.`,
      )
      await load()
    } catch (requestError) {
      setError(requestError.message || 'Could not confirm this transaction.')
    }
  }

  const confirmedTotal = transactions
    .filter((transaction) => transaction.status === 'Confirmed')
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
  const pendingCount = transactions.filter((transaction) => transaction.status === 'Pending').length
  const refundedTotal = transactions
    .filter((transaction) => transaction.status === 'Refunded')
    .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
  const visibleTransactions = transactions.filter((transaction) =>
    `${transaction.code} ${transaction.school_name || transaction.schools?.name || ''} ${transaction.phone || ''}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  )

  return (
    <div className="card">
      <h3>M-Pesa transactions</h3>
      <div className="grid5">
        <div className="card kpi">
          <span>Total collected</span>
          <b>KES {confirmedTotal.toLocaleString()}</b>
        </div>
        <div className="card kpi">
          <span>Pending</span>
          <b>{pendingCount}</b>
        </div>
        <div className="card kpi">
          <span>Refunded</span>
          <b>KES {refundedTotal.toLocaleString()}</b>
        </div>
      </div>

      <h3 style={{ marginTop: 14 }}>Send STK Push</h3>
      <div className="row2">
        <div>
          <label>Payer phone</label>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0712345678"
          />
        </div>
        <div>
          <label>Amount (KES)</label>
          <input
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
      </div>
      <label>Account reference</label>
      <input
        value={reference}
        onChange={(event) => setReference(event.target.value)}
        placeholder="CRV-1023 / INV-001"
      />
      <button className="btn" style={{ marginTop: 10 }} onClick={sendStk}>
        Create STK transaction
      </button>
      {message && (
        <p className="muted" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {(() => {
        const channels = []
        if (paymentInfo?.payment_phone) channels.push(`Phone: ${paymentInfo.payment_phone}`)
        if (paymentInfo?.till_number) channels.push(`Till: ${paymentInfo.till_number}`)
        if (paymentInfo?.paybill_number)
          channels.push(
            `Paybill: ${paymentInfo.paybill_number}` +
              (paymentInfo.paybill_account_note ? ` (${paymentInfo.paybill_account_note})` : ''),
          )
        return channels.length ? (
          <p className="muted">
            {paymentInfo?.payment_name || 'CEREVYON Technologies'} accepts:{' '}
            <b>{channels.join(' • ')}</b>
            {paymentInfo?.payment_note ? ` — ${paymentInfo.payment_note}` : ''}
          </p>
        ) : (
          <p className="muted">
            No payment channels configured yet — set phone/till/paybill in Pricing Settings.
          </p>
        )
      })()}

      <h3 style={{ marginTop: 14 }}>All transactions</h3>
      <input
        placeholder="Search code / school / phone"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        style={{ maxWidth: 280 }}
      />
      {visibleTransactions.length ? (
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>School</th>
              <th>Phone</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleTransactions.map((transaction) => (
              <tr key={transaction.id || transaction.code}>
                <td>
                  <b>{transaction.code}</b>
                </td>
                <td>{transaction.school_name || transaction.schools?.name || '—'}</td>
                <td>{transaction.phone || '—'}</td>
                <td>{transaction.method}</td>
                <td>KES {Number(transaction.amount || 0).toLocaleString()}</td>
                <td>{transaction.status}</td>
                <td>
                  {transaction.status === 'Pending' && (
                    <button className="btn small" onClick={() => confirm(transaction)}>
                      Confirm payment
                    </button>
                  )}
                  {transaction.status === 'Confirmed' && (
                    <button className="btn ghost small" onClick={() => refund(transaction)}>
                      Mark refunded
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">
          {error ? 'Transactions are unavailable.' : 'No transactions found.'}
        </p>
      )}
    </div>
  )
}
