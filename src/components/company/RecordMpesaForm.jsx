import React, { useState } from 'react'
import { recordMpesa } from '../../services/billingService'
import { useToast } from '../../context/ToastContext'
export default function RecordMpesaForm({ onCreated }) {
  const toast = useToast()
  const [school, setSchool] = useState('Eagle Crest Senior School')
  const [amt, setAmt] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const submit = async () => {
    if (!amt || Number(amt) <= 0) {
      setErr('Enter a positive amount.')
      return
    }
    if (!/^[A-Z0-9]{10}$/.test(code.trim().toUpperCase())) {
      setErr('Code must be exactly 10 uppercase letters or digits.')
      return
    }
    try {
      await recordMpesa({ school, amount: parseInt(amt, 10), code: code.trim().toUpperCase() })
      setErr('')
      onCreated?.()
      toast.success('M-Pesa payment recorded')
    } catch (e) {
      setErr(e.message || 'This M-Pesa code is already recorded.')
    }
  }
  return (
    <div className="card">
      <h3>Record M-Pesa payment</h3>
      <div className="row2">
        <div>
          <label>School</label>
          <select value={school} onChange={(e) => setSchool(e.target.value)}>
            <option>Eagle Crest Senior School</option>
            <option>Riverside Senior School</option>
            <option>Hilltop Senior School</option>
          </select>
        </div>
        <div>
          <label>Amount (KES)</label>
          <input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} />
        </div>
      </div>
      <label>M-Pesa code</label>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="QK7X9AB2LM"
      />
      {err && <p className="err">{err}</p>}
      <button className="btn" style={{ marginTop: 10 }} onClick={submit}>
        Record payment
      </button>
    </div>
  )
}
