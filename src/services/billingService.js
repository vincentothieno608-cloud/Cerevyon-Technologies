import { authenticatedRequest } from '../api.js'
const call = async (path, opts = {}) => {
  const response = await authenticatedRequest(`/api/company/billing${path}`, opts)
  return response?.data ?? response
}
export const recordMpesa = (p) => call('/mpesa', { method: 'POST', body: JSON.stringify(p) })
export const sendStk = (p) => call('/mpesa/stk', { method: 'POST', body: JSON.stringify(p) })
export const refundMpesa = (code) => call(`/mpesa/${code}/refund`, { method: 'POST' })
export const reconcileMpesa = () => call('/mpesa/reconcile', { method: 'POST' })
export const getMpesa = () => call('/mpesa')
