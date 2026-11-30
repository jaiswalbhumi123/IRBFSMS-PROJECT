import api from './api';

/** Financial Services module API service (loans, credit cards, KYC docs, history). */
export const financialService = {
  getStats: () => api.get('/financial/stats').then((r) => r.data),
  getLoans: () => api.get('/financial/loans').then((r) => r.data),
  createLoan: (payload) => api.post('/financial/loans', payload).then((r) => r.data),
  updateLoanStatus: (id, status) => api.put(`/financial/loans/${id}/status`, { status }).then((r) => r.data),
  getCreditCards: () => api.get('/financial/credit-cards').then((r) => r.data),
  createCreditCard: (payload) => api.post('/financial/credit-cards', payload).then((r) => r.data),
  updateCreditCardStatus: (id, status) => api.put(`/financial/credit-cards/${id}/status`, { status }).then((r) => r.data),
  getDocuments: () => api.get('/financial/documents').then((r) => r.data),
  uploadDocument: (formData) => api.post('/financial/documents', formData).then((r) => r.data),
  deleteDocument: (id) => api.delete(`/documents/${id}`).then((r) => r.data),
  getCustomerHistory: (identifier) =>
    api.get(`/financial/customer-history/${encodeURIComponent(identifier)}`).then((r) => r.data)
};
