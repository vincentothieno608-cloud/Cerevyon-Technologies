import { authenticatedRequest } from '../api.js'
export const MINIMUM = 10000 // HARD-CODED. Never editable. Do not put in an input.
const call = async (path, opts = {}) => {
  const d = await authenticatedRequest(`/api/company/pricing${path}`, opts)
  return d?.data || d
}
export const getPricing = () => call('/')
export const updatePricing = (p) =>
  call('/', {
    method: 'PUT',
    body: JSON.stringify({
      rate: p.rate,
      effectiveFrom: p.effectiveFrom,
      paymentPhone: p.paymentPhone ?? '',
      paymentName: p.paymentName ?? 'CEREVYON Technologies',
      paymentNote: p.paymentNote ?? '',
      tillNumber: p.tillNumber ?? '',
      paybillNumber: p.paybillNumber ?? '',
      paybillAccountNote: p.paybillAccountNote ?? '',
    }),
  }) // only rate + payment info sent, never minimum
export const getPricingHistory = () => call('/history')
export function calculateTotal(students, rate) {
  const s = parseInt(students || 0, 10)
  return Math.max(MINIMUM, s * rate)
}
export function formatKES(n) {
  return 'KES ' + parseInt(n || 0, 10).toLocaleString()
}
