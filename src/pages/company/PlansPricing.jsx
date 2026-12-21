import React, { useEffect, useState } from 'react'
import RoleBanner from '../../components/company/RoleBanner'
import PricingSettingsCard from '../../components/company/PricingSettingsCard'
import PricingCalculator from '../../components/company/PricingCalculator'
import PricingExamples from '../../components/company/PricingExamples'
import PricingPreview from '../../components/company/PricingPreview'
import PricingHistory from '../../components/company/PricingHistory'
import PricingHowItApplies from '../../components/company/PricingHowItApplies'
import WhoCanDoWhat from '../../components/company/WhoCanDoWhat'
import { getPricing, updatePricing, getPricingHistory } from '../../services/pricingService'
import { getStudentCounts } from '../../services/companyService'
import { useAuth } from '../../context/AuthContext'
export default function PlansPricing() {
  const { user } = useAuth()
  const staffRole = user?.companyRole || user?.role
  const isSuper = staffRole === 'Super Admin'
  const [pricing, setPricing] = useState({
    rate: 100,
    effectiveFrom: '2026-12-09',
    paymentPhone: '',
    paymentName: 'CEREVYON Technologies',
    paymentNote: '',
    tillNumber: '',
    paybillNumber: '',
    paybillAccountNote: '',
  })
  const [savedPricing, setSavedPricing] = useState({
    rate: 100,
    effectiveFrom: '2026-12-09',
    paymentPhone: '',
    paymentName: 'CEREVYON Technologies',
    paymentNote: '',
    tillNumber: '',
    paybillNumber: '',
    paybillAccountNote: '',
  })
  const [history, setHistory] = useState([])
  const [students, setStudents] = useState(240)
  const [liveStudents, setLiveStudents] = useState(null)
  const [plan, setPlan] = useState('Standard')
  const [msg, setMsg] = useState('')
  const [loadError, setLoadError] = useState('')

  // Live platform-wide student count: grows automatically when schools
  // register students and shrinks when students finish school (e.g. a
  // Grade 12 learner is marked graduated). Super Admins can re-sync below.
  const refreshLiveCount = async () => {
    try {
      const counts = await getStudentCounts()
      setLiveStudents(counts?.active ?? 0)
      setStudents(counts?.active ?? 0)
      return counts
    } catch {
      return null
    }
  }
  useEffect(() => {
    let active = true
    refreshLiveCount()
    getPricing()
      .then((d) => {
        if (!active) return
        const next = {
          rate: d.rate,
          effectiveFrom: d.effective_from || '2026-12-09',
          paymentPhone: d.payment_phone || '',
          paymentName: d.payment_name || 'CEREVYON Technologies',
          paymentNote: d.payment_note || '',
          tillNumber: d.till_number || '',
          paybillNumber: d.paybill_number || '',
          paybillAccountNote: d.paybill_account_note || '',
        }
        setPricing(next)
        setSavedPricing(next)
      })
      .catch((e) => {
        if (active) setLoadError(e.message || 'Could not load pricing settings.')
      })
    getPricingHistory()
      .then((rows) => {
        if (!active) return
        if (!Array.isArray(rows)) {
          setLoadError('Pricing history returned an invalid response.')
          return
        }
        setHistory(rows)
      })
      .catch((e) => {
        if (active) setLoadError(e.message || 'Could not load pricing history.')
      })
    return () => {
      active = false
    }
  }, [])
  const save = async () => {
    if (!isSuper) {
      setMsg('Only Super Admin can save price changes.')
      return
    }
    if (!pricing.rate || pricing.rate <= 0) {
      setMsg('Rate must be above 0.')
      return
    }
    setMsg('')
    setLoadError('')
    try {
      await updatePricing(pricing)
    } catch (e) {
      setMsg(e.message || 'Unable to save pricing settings.')
      return
    }
    setHistory((h) => [
      {
        date: new Date().toISOString().slice(0, 10),
        changedBy: 'Super Admin',
        oldRate: savedPricing.rate,
        newRate: pricing.rate,
        effectiveFrom: pricing.effectiveFrom,
      },
      ...h,
    ])
    setSavedPricing(pricing)
    setMsg('Rate saved. Calculator, preview and school totals now use the new rate.')
  }
  return (
    <div>
      <RoleBanner role={staffRole} />
      {loadError && (
        <p className="err" role="alert">
          {loadError}
        </p>
      )}
      <PricingSettingsCard pricing={pricing} setPricing={setPricing} disabled={!isSuper} />
      <PricingCalculator
        students={students}
        setStudents={setStudents}
        plan={plan}
        setPlan={setPlan}
        pricing={pricing}
        liveStudents={liveStudents}
        onRefreshLive={refreshLiveCount}
      />
      <PricingExamples pricing={pricing} />
      <PricingPreview students={students} plan={plan} pricing={pricing} />
      <PricingHowItApplies />
      <PricingHistory items={history} />
      <WhoCanDoWhat />
      <div className="card flex-between">
        <div>
          <label>Effective from</label>
          <input
            type="date"
            value={pricing.effectiveFrom}
            disabled={!isSuper}
            onChange={(e) => setPricing({ ...pricing, effectiveFrom: e.target.value })}
          />
        </div>
        <div className="flex">
          <button
            className="btn ghost"
            onClick={() => {
              setPricing(savedPricing)
              setMsg('')
            }}
          >
            Discard
          </button>
          <button
            className="btn"
            disabled={!isSuper}
            title={!isSuper ? 'Only Super Admin can change prices' : ''}
            onClick={save}
          >
            Save changes
          </button>
        </div>
      </div>
      {msg && (
        <p
          className={msg.startsWith('Rate saved.') ? 'muted' : 'err'}
          role={msg.startsWith('Rate saved.') ? 'status' : 'alert'}
        >
          {msg}
        </p>
      )}
    </div>
  )
}
