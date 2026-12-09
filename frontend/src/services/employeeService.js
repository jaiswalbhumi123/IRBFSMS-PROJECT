import api from './api';

/** Employee workspace API service (dashboard, tasks, breaks, worklog, WFH). */
export const employeeService = {
  getDashboardData: () => api.get('/employee/dashboard-data').then((r) => r.data),
  getWorkLog: () => api.get('/employee/work-log').then((r) => r.data),
  selectModule: (module) => api.put('/employee/select-module', { module }).then((r) => r.data),
  startBreak: (config = {}) => api.post('/employee/break/start', {}, config).then((r) => r.data),
  endBreak: () => api.post('/employee/break/end').then((r) => r.data),
  updateTaskStatus: (taskId, payload) => api.put(`/employee/tasks/${taskId}/status`, payload).then((r) => r.data),
  submitDailyReport: (payload) => api.post('/employee/daily-report', payload).then((r) => r.data),
  getMyWfhStatus: () => api.get('/employee/my-wfh-status').then((r) => r.data),
  applyWfh: (payload, config = {}) => api.post('/employee/apply-wfh', payload, config).then((r) => r.data)
};
