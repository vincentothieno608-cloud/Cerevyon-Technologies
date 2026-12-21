const m = require('../models/company/pricing.model')
const team = require('../models/company/team.model')
const { MINIMUM, calculateTotal } = require('../utils/pricing')
exports.get = async () => {
  const p = await m.get()
  return { ...p, minimum: MINIMUM }
}
exports.history = () => m.historyList()
exports.calculate = async (students) => {
  const p = await m.get()
  const s = parseInt(students || 0, 10)
  const calc = s * p.rate
  const total = calculateTotal(s, p.rate)
  return {
    students: s,
    rate: p.rate,
    minimum: MINIMUM,
    calculation: calc,
    usesMinimum: calc < MINIMUM,
    total,
    formula: `MAX(${MINIMUM}, ${s} x ${p.rate})`,
  }
}
exports.update = async ({
  staffName,
  rate,
  effectiveFrom,
  paymentPhone,
  paymentName,
  paymentNote,
  tillNumber,
  paybillNumber,
  paybillAccountNote,
}) => {
  const old = await m.get()
  const updated = await m.update({
    rate: Number(rate),
    effectiveFrom,
    paymentPhone,
    paymentName,
    paymentNote,
    tillNumber,
    paybillNumber,
    paybillAccountNote,
  })
  await m.historyAdd({
    changed_by: staffName,
    old_rate: old.rate,
    new_rate: Number(rate),
    effective_from: effectiveFrom || updated.effective_from,
  })
  await team.auditAdd({
    staff_name: staffName,
    action: `Changed rate: ${old.rate} -> ${rate} per student. Minimum stays 10000.`,
  })
  return { ...updated, minimum: MINIMUM }
}
