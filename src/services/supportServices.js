import { authenticatedRequest } from '../api.js'
export const getTickets = () => authenticatedRequest('/api/company/support/tickets')
export const updateTicket = (id, p) =>
  authenticatedRequest(`/api/company/support/tickets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(p),
  })
