import api from './api';

/** Authentication API calls for Staff (Admin/Employee) and Customer portals. */
export const authService = {
  staffLogin: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
  staffLogout: (sessionId) => api.post('/auth/logout', { sessionId }).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  customerLogin: (credentials) => api.post('/customer/login', credentials).then((r) => r.data),
  customerRegister: (payload) => api.post('/customer/register', payload).then((r) => r.data)
};
