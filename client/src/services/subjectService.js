import { api } from './api';

export const subjectService = {
  listByPlan: (planId) => api.get(`/plans/${planId}/subjects`),
  getById: (subjectId) => api.get(`/subjects/${subjectId}`),
  create: (planId, payload) => api.post(`/plans/${planId}/subjects`, payload),
  update: (subjectId, payload) => api.patch(`/subjects/${subjectId}`, payload),
  remove: (subjectId) => api.delete(`/subjects/${subjectId}`),
};
