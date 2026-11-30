import api from './api';

/** Public Customer Portal API service (loan/card apply, tracking, applications). */
export const customerService = {
  applyLoan: (formData) => api.post('/customer/apply-loan', formData).then((r) => r.data),
  applyCreditCard: (formData) => api.post('/customer/apply-card', formData).then((r) => r.data),
  getMyApplications: () => api.get('/customer/my-applications').then((r) => r.data),
  trackApplication: (id) => api.get(`/customer/track/${encodeURIComponent(id)}`).then((r) => r.data)
};
