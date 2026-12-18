import {
  createStudyPlan,
  deleteStudyPlanByIdForUser,
  findStudyPlanByIdForUser,
  listStudyPlansByUser,
  updateStudyPlanByIdForUser,
} from '../db/studyPlanQueries.js';
import { listSubjectsByPlanForUser } from '../db/subjectQueries.js';
import { AppError } from '../utils/AppError.js';
import {
  assertValidUuid,
  optionalString,
  parseIntegerInRange,
  parseOptionalDate,
  requireString,
} from '../utils/validators.js';

export const getUserStudyPlans = async (userId, { archived } = {}) => {
  let archivedFilter;
  if (archived === 'true') {
    archivedFilter = true;
  } else if (archived === 'false') {
    archivedFilter = false;
  }

  return listStudyPlansByUser(userId, { archived: archivedFilter });
};

export const getUserStudyPlanById = async (planId, userId) => {
  assertValidUuid(planId, 'Study plan ID');
  const plan = await findStudyPlanByIdForUser(planId, userId);

  if (!plan) {
    throw new AppError('Study plan not found.', 404);
  }

  const subjects = await listSubjectsByPlanForUser(planId, userId);
  return { ...plan, subjects };
};

export const createUserStudyPlan = async (user, payload) => {
  const title = requireString(payload.title, 'Plan title', { min: 2, max: 160 });
  const description = optionalString(payload.description, 'Description', { max: 2000 });
  const targetDate = parseOptionalDate(
    payload.targetDate ?? payload.target_date,
    'Target date'
  );

  const rawCapacity = payload.dailyCapacityMinutes ?? payload.daily_capacity_minutes;
  const dailyCapacityMinutes =
    rawCapacity === undefined || rawCapacity === null
      ? user.default_daily_capacity_minutes
      : parseIntegerInRange(rawCapacity, 'Daily study capacity (minutes)', {
          min: 15,
          max: 720,
        });

  return createStudyPlan({
    userId: user.id,
    title,
    description,
    targetDate,
    dailyCapacityMinutes,
  });
};

export const updateUserStudyPlan = async (planId, userId, payload) => {
  assertValidUuid(planId, 'Study plan ID');
  const existing = await findStudyPlanByIdForUser(planId, userId);

  if (!existing) {
    throw new AppError('Study plan not found.', 404);
  }

  const title =
    payload.title === undefined
      ? existing.title
      : requireString(payload.title, 'Plan title', { min: 2, max: 160 });

  const description =
    payload.description === undefined
      ? existing.description
      : optionalString(payload.description, 'Description', { max: 2000 });

  const hasTargetDate =
    Object.hasOwn(payload, 'targetDate') || Object.hasOwn(payload, 'target_date');
  const targetDate = hasTargetDate
    ? parseOptionalDate(payload.targetDate ?? payload.target_date, 'Target date')
    : existing.target_date;

  const rawCapacity = payload.dailyCapacityMinutes ?? payload.daily_capacity_minutes;
  const dailyCapacityMinutes =
    rawCapacity === undefined
      ? existing.daily_capacity_minutes
      : parseIntegerInRange(rawCapacity, 'Daily study capacity (minutes)', {
          min: 15,
          max: 720,
        });

  const rawArchived = payload.isArchived ?? payload.is_archived;
  let isArchived = existing.is_archived;
  if (rawArchived !== undefined) {
    if (typeof rawArchived !== 'boolean') {
      throw new AppError('isArchived must be a boolean.', 400);
    }
    isArchived = rawArchived;
  }

  return updateStudyPlanByIdForUser(planId, userId, {
    title,
    description,
    targetDate,
    dailyCapacityMinutes,
    isArchived,
  });
};

export const deleteUserStudyPlan = async (planId, userId) => {
  assertValidUuid(planId, 'Study plan ID');
  const deleted = await deleteStudyPlanByIdForUser(planId, userId);

  if (!deleted) {
    throw new AppError('Study plan not found.', 404);
  }

  return deleted;
};
