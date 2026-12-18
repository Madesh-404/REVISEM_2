import { findStudyPlanByIdForUser } from '../db/studyPlanQueries.js';
import {
  createSubject,
  deleteSubjectByIdForUser,
  findSubjectByIdForUser,
  listSubjectsByPlanForUser,
  updateSubjectByIdForUser,
} from '../db/subjectQueries.js';
import { listTopicsBySubjectForUser } from '../db/topicQueries.js';
import { AppError } from '../utils/AppError.js';
import {
  assertValidUuid,
  optionalString,
  requireString,
  validateHexColor,
} from '../utils/validators.js';

export const getPlanSubjects = async (planId, userId) => {
  assertValidUuid(planId, 'Study plan ID');
  const plan = await findStudyPlanByIdForUser(planId, userId);

  if (!plan) {
    throw new AppError('Study plan not found.', 404);
  }

  return listSubjectsByPlanForUser(planId, userId);
};

export const getUserSubjectById = async (subjectId, userId) => {
  assertValidUuid(subjectId, 'Subject ID');
  const subject = await findSubjectByIdForUser(subjectId, userId);

  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  const topics = await listTopicsBySubjectForUser(subjectId, userId);
  return { ...subject, topics };
};

export const createPlanSubject = async (planId, userId, payload) => {
  assertValidUuid(planId, 'Study plan ID');
  const plan = await findStudyPlanByIdForUser(planId, userId);

  if (!plan) {
    throw new AppError('Study plan not found.', 404);
  }

  const name = requireString(payload.name, 'Subject name', { min: 1, max: 120 });
  const description = optionalString(payload.description, 'Description', { max: 2000 });
  const color = validateHexColor(payload.color, '#4f46e5');

  return createSubject({
    studyPlanId: planId,
    name,
    description,
    color,
  });
};

export const updateUserSubject = async (subjectId, userId, payload) => {
  assertValidUuid(subjectId, 'Subject ID');
  const existing = await findSubjectByIdForUser(subjectId, userId);

  if (!existing) {
    throw new AppError('Subject not found.', 404);
  }

  const name =
    payload.name === undefined
      ? existing.name
      : requireString(payload.name, 'Subject name', { min: 1, max: 120 });
  const description =
    payload.description === undefined
      ? existing.description
      : optionalString(payload.description, 'Description', { max: 2000 });
  const color =
    payload.color === undefined
      ? existing.color
      : validateHexColor(payload.color, existing.color);

  return updateSubjectByIdForUser(subjectId, userId, {
    name,
    description,
    color,
  });
};

export const deleteUserSubject = async (subjectId, userId) => {
  assertValidUuid(subjectId, 'Subject ID');
  const deleted = await deleteSubjectByIdForUser(subjectId, userId);

  if (!deleted) {
    throw new AppError('Subject not found.', 404);
  }

  return deleted;
};
