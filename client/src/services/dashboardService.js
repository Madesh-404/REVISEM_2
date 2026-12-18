import { api } from './api';

export const dashboardService = {
  getSummary: (today = '') => {
    const qs = today ? `?today=${encodeURIComponent(today)}` : '';
    return api.get(`/dashboard${qs}`);
  },
};
