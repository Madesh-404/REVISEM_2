import { api } from './api';

export const authService = {
  register: (payload) => api.post('/auth/register', payload, { skipAuthReset: true }),
  login: (payload) => api.post('/auth/login', payload, { skipAuthReset: true }),
  logout: () => api.post('/auth/logout', {}),
  me: () => api.get('/auth/me'),
  updateMe: (payload) => api.patch('/auth/me', payload),
};
