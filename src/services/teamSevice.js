import { authenticatedRequest } from '../api.js'
const call = (path, opts = {}) => authenticatedRequest(`/api/company/team${path}`, opts)
export const getTeam = () => call('/staff')
export const inviteStaff = (p) => call('/invite', { method: 'POST', body: JSON.stringify(p) })
export const resendInvite = (id) => call(`/${id}/resend`, { method: 'POST' })
export const revokeInvite = (id) => call(`/${id}/revoke`, { method: 'POST' })
export const getAudit = () => call('/audit')
