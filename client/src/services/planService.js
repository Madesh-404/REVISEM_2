import { api } from './api';

export const planService = {
  list: (archived = 'all') => {
    const query = archived === 'all' ? '' : `?archived=${archived}`;
    return api.get(`/plans${query}`);
  },
  getById: (planId) => api.get(`/plans/${planId}`),
  create: (payload) => api.post('/plans', payload),
  update: (planId, payload) => api.patch(`/plans/${planId}`, payload),
  remove: (planId) => api.delete(`/plans/${planId}`),
};
