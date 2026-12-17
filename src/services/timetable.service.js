import { authenticatedRequest } from '../api.js'
// The account's current school is persisted by SchoolContext under this key.
const SCHOOL_KEY = 'cerevyon-current-school-v1'

const req = (path, opts = {}) => {
  const headers = { ...(opts.headers || {}) }
  if (!headers['x-school-id']) {
    try {
      const school = JSON.parse(localStorage.getItem(SCHOOL_KEY) || 'null')
      if (school && school.id) headers['x-school-id'] = school.id
    } catch {
      // No readable school - let the backend derive it from the account.
    }
  }
  return authenticatedRequest(`/api${path}`, { ...opts, headers })
}
export const timetableApi = {
  list: () => req('/timetables'),
  create: (d) => req('/timetables', { method: 'POST', body: JSON.stringify(d) }),
  duplicate: (id) => req(`/timetables/${id}/duplicate`, { method: 'POST' }),
  remove: (id) => req(`/timetables/${id}`, { method: 'DELETE' }),
  generate: (id) => req(`/timetables/${id}/generate`, { method: 'POST' }),
  clear: (id) => req(`/timetables/${id}/clear`, { method: 'POST' }),
  validate: (id) => req(`/timetables/${id}/validate`),
  entries: (id) => req(`/timetables/${id}/entries`),
}
export const timeSlotApi = {
  list: () => req('/time-slots'),
  create: (d) => req('/time-slots', { method: 'POST', body: JSON.stringify(d) }),
}
export const subjectApi = { list: () => req('/subjects') }
export const classApi = { list: () => req('/classes') }
export const teacherApi = {
  list: () => req('/teachers'),
  staffDirectory: () => req('/teachers/staff-directory'),
  create: (data) => req('/teachers', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => req(`/teachers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  allocations: () => req('/teachers/allocations/all'),
  saveAllocation: (data) =>
    req('/teachers/allocations', { method: 'POST', body: JSON.stringify(data) }),
}
export const dutyApi = {
  list: (cat) => req(`/duties?category=${cat}`),
  create: (d) => req('/duties', { method: 'POST', body: JSON.stringify(d) }),
  remove: (id) => req(`/duties/${id}`, { method: 'DELETE' }),
}
