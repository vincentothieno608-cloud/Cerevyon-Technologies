import { authenticatedRequest } from '../api.js';
const req = (path, opts = {}) => {
  const schoolId = localStorage.getItem('school_id');
  const headers = schoolId ? { 'x-school-id': schoolId } : {};
  return authenticatedRequest(`/api${path}`, {
    ...opts,
    headers: { ...headers, ...opts.headers },
  });
};
export const timetableApi = {
  list: () => req('/timetables'),
  create: (d) => req('/timetables', { method: 'POST', body: JSON.stringify(d) }),
  duplicate: (id) => req(`/timetables/${id}/duplicate`, { method: 'POST' }),
  remove: (id) => req(`/timetables/${id}`, { method: 'DELETE' }),
  generate: (id) => req(`/timetables/${id}/generate`, { method: 'POST' }),
  clear: (id) => req(`/timetables/${id}/clear`, { method: 'POST' }),
  validate: (id) => req(`/timetables/${id}/validate`),
  entries: (id) => req(`/timetables/${id}/entries`),
};
export const timeSlotApi = {
  list: () => req('/time-slots'),
  create: (d) => req('/time-slots', { method: 'POST', body: JSON.stringify(d) }),
};
export const subjectApi = { list: () => req('/subjects') };
export const classApi = { list: () => req('/classes') };
export const teacherApi = {
  list: () => req('/teachers'),
  staffDirectory: () => req('/teachers/staff-directory'),
  create: (data) => req('/teachers', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => req(`/teachers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  allocations: () => req('/teachers/allocations/all'),
  saveAllocation: (data) => req('/teachers/allocations', { method: 'POST', body: JSON.stringify(data) }),
};
export const dutyApi = {
  list: (cat) => req(`/duties?category=${cat}`),
  create: (d) => req('/duties', { method: 'POST', body: JSON.stringify(d) }),
  remove: (id) => req(`/duties/${id}`, { method: 'DELETE' }),
};