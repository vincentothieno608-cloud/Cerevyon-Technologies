import { authenticatedRequest } from '../api.js'
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ''
).replace(/\/$/, '')
const publicCompanyRequest = async (path, payload) => {
  const response = await fetch(`${API_BASE_URL}/api/company/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok)
    throw new Error(result?.error || result?.message || `Request failed (${response.status}).`)
  return result?.data ?? result
}
const call = async (path, opts = {}) => {
  const response = await authenticatedRequest(`/api/company${path}`, opts)
  return response?.data ?? response
}
export const getOverview = () => call('/overview')
export const getStudentCounts = () => call('/overview/students')
export const confirmMpesa = (code) =>
  call(`/billing/mpesa/${encodeURIComponent(code)}/confirm`, { method: 'POST' })
export const getSchools = () => call('/schools')
export const getSchoolDetail = (id) => call(`/schools/${id}`)
export const createSchool = (p) => call('/schools', { method: 'POST', body: JSON.stringify(p) })
export const changePlan = (id, plan) =>
  call(`/schools/${id}/plan`, { method: 'PUT', body: JSON.stringify({ plan }) })
export const toggleSchoolStatus = (id) => call(`/schools/${id}/toggle-status`, { method: 'POST' })
export const resetAdminPassword = (id) =>
  call(`/schools/${id}/reset-admin-password`, { method: 'POST' })
export const getRequests = () => call('/requests')
export const approveRequest = (id) => call(`/requests/${id}/approve`, { method: 'POST' })
export const declineRequest = (id) => call(`/requests/${id}/decline`, { method: 'POST' })
export const createDemoRequest = (p) =>
  call('/requests/demo', { method: 'POST', body: JSON.stringify(p) })
export const createSchoolsBulk = (rows) =>
  call('/schools/bulk', { method: 'POST', body: JSON.stringify({ rows }) })
export const getCompanyLogo = () => call('/branding/logo')
export const uploadCompanyLogo = (payload) =>
  call('/branding/logo', { method: 'PUT', body: JSON.stringify(payload) })

export const getSubscriptions = () => call('/billing/subscriptions')
export const getMpesaTransactions = () => call('/billing/mpesa')
export const recordMpesa = (p) =>
  call('/billing/mpesa', { method: 'POST', body: JSON.stringify(p) })
export const sendMpesaStk = (p) =>
  call('/billing/mpesa/stk', { method: 'POST', body: JSON.stringify(p) })
export const refundMpesa = (code) =>
  call(`/billing/mpesa/${encodeURIComponent(code)}/refund`, { method: 'POST' })
export const reconcileMpesa = () => call('/billing/mpesa/reconcile', { method: 'POST' })

export const getSupportTickets = () => call('/support/tickets')
export const updateSupportTicket = (id, p) =>
  call(`/support/tickets/${id}`, { method: 'PUT', body: JSON.stringify(p) })

export const getSystemFlags = () => call('/system/flags')
export const setSystemFlag = (key, on) =>
  call('/system/flags', { method: 'POST', body: JSON.stringify({ key, on }) })
export const getSystemStatus = () => call('/system/status')

export const getCompanyTeam = () => call('/team/staff')
export const inviteCompanyStaff = (p) =>
  call('/team/invite', { method: 'POST', body: JSON.stringify(p) })
export const resendCompanyInvite = (id) => call(`/team/${id}/resend`, { method: 'POST' })
export const revokeCompanyInvite = (id) => call(`/team/${id}/revoke`, { method: 'POST' })
export const getCompanyAudit = () => call('/team/audit')
export const getCompanyAccess = () => call('/team/access')
export const verifyCompanyGate = (code) => publicCompanyRequest('gate', { code })
export const bootstrapCompanyAccount = (payload) => publicCompanyRequest('bootstrap', payload)
