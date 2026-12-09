import api from './api';

/** Public Customer Portal API service (loan/card apply, tracking, applications). */
export const customerService = {
  applyLoan: (formData, config = {}) => api.post('/customer/apply-loan', formData, config).then((r) => r.data),
  applyCreditCard: (formData, config = {}) => api.post('/customer/apply-card', formData, config).then((r) => r.data),
  getMyApplications: () => api.get('/customer/my-applications').then((r) => r.data),
  trackApplication: (id) => api.get(`/customer/track/${encodeURIComponent(id)}`).then((r) => r.data)
};
