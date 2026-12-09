import api from './api';

/** Admin control center API service (monitoring, WFH, users, reports, tasks). */
export const adminService = {
  getLiveEmployees: (date) => api.get(`/admin/live-employees?date=${date}`).then((r) => r.data),
  getMonitorStats: (date) => api.get(`/admin/stats?date=${date}`).then((r) => r.data),
  getEmployeeProfile: (id, date) => api.get(`/admin/employee/${id}?date=${date}`).then((r) => r.data),
  getOverviewCharts: () => api.get('/admin/overview-charts').then((r) => r.data),
  getWfhRequests: () => api.get('/admin/wfh-requests').then((r) => r.data),
  updateWfhStatus: (id, payload) => api.put(`/admin/wfh-requests/${id}`, payload).then((r) => r.data),
  createWfhRequest: (payload) => api.post('/admin/wfh-requests', payload).then((r) => r.data),
  getReportsAnalytics: () => api.get('/admin/reports-analytics').then((r) => r.data),
  getUsers: () => api.get('/admin/users').then((r) => r.data),
  createUser: (payload) => api.post('/admin/users', payload).then((r) => r.data),
  assignTask: (payload, config = {}) => api.post('/tasks', payload, config).then((r) => r.data)
};
