import { api } from './api';

export const topicService = {
  listBySubject: (subjectId) => api.get(`/subjects/${subjectId}/topics`),
  getById: (topicId) => api.get(`/topics/${topicId}`),
  create: (subjectId, payload) => api.post(`/subjects/${subjectId}/topics`, payload),
  update: (topicId, payload) => api.patch(`/topics/${topicId}`, payload),
  remove: (topicId) => api.delete(`/topics/${topicId}`),
};
