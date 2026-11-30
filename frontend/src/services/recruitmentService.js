import api from './api';

/** Recruitment module API service (jobs, candidates, interviews, resumes). */
export const recruitmentService = {
  getStats: () => api.get('/candidates/stats').then((r) => r.data),
  getJobs: () => api.get('/jobs').then((r) => r.data),
  createJob: (payload) => api.post('/jobs', payload).then((r) => r.data),
  updateJob: (id, payload) => api.put(`/jobs/${id}`, payload).then((r) => r.data),
  deleteJob: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),
  toggleJobStatus: (id, status) => api.put(`/jobs/${id}/status`, { status }).then((r) => r.data),
  getCandidates: () => api.get('/candidates').then((r) => r.data),
  getCandidateById: (id) => api.get(`/candidates/${id}`).then((r) => r.data),
  createCandidate: (formData) => api.post('/candidates', formData).then((r) => r.data),
  updateCandidate: (id, payload) => api.put(`/candidates/${id}`, payload).then((r) => r.data),
  deleteCandidate: (id) => api.delete(`/candidates/${id}`).then((r) => r.data),
  uploadCandidateResume: (id, formData) => api.post(`/candidates/${id}/resume`, formData).then((r) => r.data),
  updateCandidateStatus: (id, status) => api.put(`/candidates/${id}/status`, { status }).then((r) => r.data),
  getInterviews: () => api.get('/interviews').then((r) => r.data),
  scheduleInterview: (payload) => api.post('/interviews', payload).then((r) => r.data),
  updateInterviewStatus: (id, status) => api.put(`/interviews/${id}/status`, { status }).then((r) => r.data)
};
