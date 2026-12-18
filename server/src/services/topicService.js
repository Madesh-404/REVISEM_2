import { findSubjectByIdForUser } from '../db/subjectQueries.js';
import {
  createTopic,
  deleteTopicByIdForUser,
  findTopicByIdForUser,
  listTopicsBySubjectForUser,
  updateTopicByIdForUser,
} from '../db/topicQueries.js';
import { AppError } from '../utils/AppError.js';
import {
  assertValidUuid,
  optionalString,
  parseIntegerInRange,
  requireString,
  validateEnumValue,
} from '../utils/validators.js';
import { scheduleInitialRevisionForTopic } from './revisionService.js';

const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

export const getSubjectTopics = async (subjectId, userId) => {
  assertValidUuid(subjectId, 'Subject ID');
  const subject = await findSubjectByIdForUser(subjectId, userId);

  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  return listTopicsBySubjectForUser(subjectId, userId);
};

export const getUserTopicById = async (topicId, userId) => {
  assertValidUuid(topicId, 'Topic ID');
  const topic = await findTopicByIdForUser(topicId, userId);

  if (!topic) {
    throw new AppError('Topic not found.', 404);
  }

  return topic;
};

export const createSubjectTopic = async (subjectId, user, payload) => {
  assertValidUuid(subjectId, 'Subject ID');
  const subject = await findSubjectByIdForUser(subjectId, user.id);

  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  const name = requireString(payload.name, 'Topic name', { min: 1, max: 180 });
  const description = optionalString(payload.description, 'Description', { max: 2000 });
  const difficulty =
    payload.difficulty === undefined
      ? 'MEDIUM'
      : validateEnumValue(payload.difficulty, 'Difficulty', DIFFICULTIES);
  const priority =
    payload.priority === undefined
      ? 'MEDIUM'
      : validateEnumValue(payload.priority, 'Priority', PRIORITIES);

  const rawEstimated = payload.estimatedMinutes ?? payload.estimated_minutes;
  const estimatedMinutes =
    rawEstimated === undefined
      ? 30
      : parseIntegerInRange(rawEstimated, 'Estimated study duration (minutes)', {
          min: 5,
          max: 480,
        });

  const rawCompleted = payload.isCompleted ?? payload.is_completed;
  let isCompleted = false;
  if (rawCompleted !== undefined) {
    if (typeof rawCompleted !== 'boolean') {
      throw new AppError('isCompleted must be a boolean.', 400);
    }
    isCompleted = rawCompleted;
  }

  const topic = await createTopic({
    subjectId,
    name,
    description,
    difficulty,
    priority,
    estimatedMinutes,
    isCompleted,
  });

  if (isCompleted) {
    return { topic, scheduledRevision: null, overloadWarning: null };
  }

  const { scheduledRevision, overloadWarning } = await scheduleInitialRevisionForTopic({
    topicId: topic.id,
    userId: user.id,
    dailyCapacityMinutes:
      subject.plan_daily_capacity_minutes ?? user.default_daily_capacity_minutes,
    todayIso: payload.today,
  });

  return { topic, scheduledRevision, overloadWarning };
};

export const updateUserTopic = async (topicId, userId, payload) => {
  assertValidUuid(topicId, 'Topic ID');
  const existing = await findTopicByIdForUser(topicId, userId);

  if (!existing) {
    throw new AppError('Topic not found.', 404);
  }

  const name =
    payload.name === undefined
      ? existing.name
      : requireString(payload.name, 'Topic name', { min: 1, max: 180 });
  const description =
    payload.description === undefined
      ? existing.description
      : optionalString(payload.description, 'Description', { max: 2000 });
  const difficulty =
    payload.difficulty === undefined
      ? existing.difficulty
      : validateEnumValue(payload.difficulty, 'Difficulty', DIFFICULTIES);
  const priority =
    payload.priority === undefined
      ? existing.priority
      : validateEnumValue(payload.priority, 'Priority', PRIORITIES);

  const rawEstimated = payload.estimatedMinutes ?? payload.estimated_minutes;
  const estimatedMinutes =
    rawEstimated === undefined
      ? existing.estimated_minutes
      : parseIntegerInRange(rawEstimated, 'Estimated study duration (minutes)', {
          min: 5,
          max: 480,
        });

  const rawCompleted = payload.isCompleted ?? payload.is_completed;
  let isCompleted = existing.is_completed;
  if (rawCompleted !== undefined) {
    if (typeof rawCompleted !== 'boolean') {
      throw new AppError('isCompleted must be a boolean.', 400);
    }
    isCompleted = rawCompleted;
  }

  return updateTopicByIdForUser(topicId, userId, {
    name,
    description,
    difficulty,
    priority,
    estimatedMinutes,
    isCompleted,
  });
};

export const deleteUserTopic = async (topicId, userId) => {
  assertValidUuid(topicId, 'Topic ID');
  const deleted = await deleteTopicByIdForUser(topicId, userId);

  if (!deleted) {
    throw new AppError('Topic not found.', 404);
  }

  return deleted;
};
