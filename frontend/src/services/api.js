import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const BACKEND_URL = API_URL.replace(/\/api\/?$/, '');

export const createIdempotencyKey = () =>
  (typeof window !== 'undefined' && window.crypto?.randomUUID)
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000
});

const isCustomerApiUrl = (url = '') => url === '/customer' || url.startsWith('/customer/');

// Request interceptor: attach per-tab staff JWT or customer JWT cleanly
api.interceptors.request.use((config) => {
  const customerToken = localStorage.getItem('customerToken');
  const staffToken = sessionStorage.getItem('token');
  const sessionId = sessionStorage.getItem('sessionId');

  const isCustomerRoute = isCustomerApiUrl(config.url || '');
  const token = isCustomerRoute ? customerToken : staffToken;

  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (!isCustomerRoute && sessionId) config.headers['x-session-id'] = sessionId;
  return config;
});

// Response interceptor: handle 401 token expiry gracefully without breaking login forms
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthRequest = url.includes('/login') || url.includes('/register');

    if (status === 401 && !isAuthRequest) {
      if (isCustomerApiUrl(url)) {
        localStorage.removeItem('customerToken');
        localStorage.removeItem('customerUser');
        if (window.location.pathname.startsWith('/customer') && window.location.pathname !== '/customer/login') {
          window.location.href = '/customer/login';
        }
      } else {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        sessionStorage.removeItem('sessionId');
        if (!window.location.pathname.startsWith('/customer') && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
