import api from './api';

/** Business & CRM module API service (leads, clients, follow-ups, documents). */
export const crmService = {
  getStats: () => api.get('/leads/dashboard-stats').then((r) => r.data),
  getLeads: () => api.get('/leads').then((r) => r.data),
  createLead: (payload) => api.post('/leads', payload).then((r) => r.data),
  updateLeadStatus: (id, status) => api.put(`/leads/${id}/status`, { status }).then((r) => r.data),
  rescheduleFollowUp: (id, payload) => api.put(`/leads/${id}/follow-up`, payload).then((r) => r.data),
  getClients: () => api.get('/clients').then((r) => r.data),
  createClient: (payload) => api.post('/clients', payload).then((r) => r.data),
  updateClientStatus: (id, status) => api.put(`/clients/${id}/status`, { status }).then((r) => r.data),
  getDocuments: () => api.get('/documents?module=Business').then((r) => r.data),
  uploadDocument: (formData) => api.post('/documents/upload', formData).then((r) => r.data),
  deleteDocument: (id) => api.delete(`/documents/${id}`).then((r) => r.data)
};
