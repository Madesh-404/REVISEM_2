import { api } from './api';

export const revisionService = {
  list: ({ planId = '', today = '' } = {}) => {
    const params = new URLSearchParams();
    if (planId) {
      params.set('planId', planId);
    }
    if (today) {
      params.set('today', today);
    }
    const qs = params.toString();
    return api.get(`/revisions${qs ? `?${qs}` : ''}`);
  },
  start: (revisionId) => api.post(`/revisions/${revisionId}/start`, {}),
  complete: (revisionId, payload) => api.post(`/revisions/${revisionId}/complete`, payload),
  skip: (revisionId) => api.post(`/revisions/${revisionId}/skip`, {}),
  reschedule: (revisionId, payload) =>
    api.patch(`/revisions/${revisionId}/reschedule`, payload),
  scheduleMissing: (payload = {}) => api.post('/revisions/schedule-missing', payload),
};
