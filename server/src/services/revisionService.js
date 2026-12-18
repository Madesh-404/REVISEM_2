import {
  completeRevisionWithAdaptiveNext,
  createRevision,
  findRevisionByIdForUser,
  findUnscheduledActiveTopicsForUser,
  listRevisionsForUser,
  rescheduleRevisionForUser,
  sumPendingMinutesForUserOnDate,
  updateRevisionStatusForUser,
} from '../db/revisionQueries.js';
import { findStudyPlanByIdForUser } from '../db/studyPlanQueries.js';
import { AppError } from '../utils/AppError.js';
import {
  assertValidUuid,
  optionalString,
  parseOptionalDate,
  validateEnumValue,
} from '../utils/validators.js';
import {
  addDaysToIsoDate,
  buildRevisionScheduleView,
  calculateAdaptiveInterval,
  evaluateDateOverload,
  getInitialRevisionSchedule,
  getTodayDateString,
} from './revisionEngine.js';

const RECALL_RATINGS = ['POOR', 'AVERAGE', 'EXCELLENT'];

const resolveTodayIso = (todayParam) => {
  if (!todayParam) {
    return getTodayDateString();
  }
  return parseOptionalDate(todayParam, 'Today date') || getTodayDateString();
};

export const scheduleInitialRevisionForTopic = async ({
  topicId,
  userId,
  dailyCapacityMinutes,
  todayIso = null,
}) => {
  const effectiveToday = resolveTodayIso(todayIso);
  const initial = getInitialRevisionSchedule(effectiveToday);

  const scheduledRevision = await createRevision({
    topicId,
    scheduledDate: initial.scheduledDate,
    status: initial.status,
    intervalDays: initial.intervalDays,
  });

  const scheduledMinutes = await sumPendingMinutesForUserOnDate(
    userId,
    initial.scheduledDate
  );

  const overloadWarning = evaluateDateOverload({
    targetDate: initial.scheduledDate,
    scheduledMinutesOnDate: scheduledMinutes,
    dailyCapacityMinutes,
  });

  return { scheduledRevision, overloadWarning };
};

export const getUserRevisionsOverview = async (user, { planId, today } = {}) => {
  const todayIso = resolveTodayIso(today);
  let effectiveCapacity = user.default_daily_capacity_minutes;
  let validPlanId = null;

  if (planId) {
    assertValidUuid(planId, 'Study plan ID');
    const plan = await findStudyPlanByIdForUser(planId, user.id);
    if (!plan) {
      throw new AppError('Study plan not found.', 404);
    }
    validPlanId = planId;
    effectiveCapacity = plan.daily_capacity_minutes;
  }

  const [revisions, unscheduledTopics] = await Promise.all([
    listRevisionsForUser(user.id, { planId: validPlanId }),
    findUnscheduledActiveTopicsForUser(user.id),
  ]);

  const scheduleView = buildRevisionScheduleView({
    revisions,
    dailyCapacityMinutes: effectiveCapacity,
    todayIso,
  });

  const unscheduledCount = validPlanId
    ? unscheduledTopics.filter((item) => item.study_plan_id === validPlanId).length
    : unscheduledTopics.length;

  return {
    ...scheduleView,
    unscheduledTopicsCount: unscheduledCount,
  };
};

export const startUserRevision = async (revisionId, userId) => {
  assertValidUuid(revisionId, 'Revision ID');
  const existing = await findRevisionByIdForUser(revisionId, userId);

  if (!existing) {
    throw new AppError('Revision not found.', 404);
  }

  if (existing.status === 'IN_PROGRESS') {
    return existing;
  }

  if (existing.status !== 'SCHEDULED') {
    throw new AppError(`Cannot start a revision with status ${existing.status}.`, 400);
  }

  return updateRevisionStatusForUser(revisionId, userId, { status: 'IN_PROGRESS' });
};

export const skipUserRevision = async (revisionId, userId) => {
  assertValidUuid(revisionId, 'Revision ID');
  const existing = await findRevisionByIdForUser(revisionId, userId);

  if (!existing) {
    throw new AppError('Revision not found.', 404);
  }

  if (existing.status !== 'SCHEDULED' && existing.status !== 'IN_PROGRESS') {
    throw new AppError(`Cannot skip a revision with status ${existing.status}.`, 400);
  }

  return updateRevisionStatusForUser(revisionId, userId, { status: 'SKIPPED' });
};

export const rescheduleUserRevision = async (revisionId, user, payload) => {
  assertValidUuid(revisionId, 'Revision ID');
  const existing = await findRevisionByIdForUser(revisionId, user.id);

  if (!existing) {
    throw new AppError('Revision not found.', 404);
  }

  if (existing.status !== 'SCHEDULED' && existing.status !== 'IN_PROGRESS') {
    throw new AppError(
      `Cannot reschedule a revision with status ${existing.status}.`,
      400
    );
  }

  const scheduledDate = parseOptionalDate(
    payload.scheduledDate ?? payload.scheduled_date,
    'Scheduled date'
  );
  if (!scheduledDate) {
    throw new AppError('Scheduled date is required.', 400);
  }

  const revision = await rescheduleRevisionForUser(revisionId, user.id, {
    scheduledDate,
  });

  const scheduledMinutes = await sumPendingMinutesForUserOnDate(user.id, scheduledDate);
  const overloadWarning = evaluateDateOverload({
    targetDate: scheduledDate,
    scheduledMinutesOnDate: scheduledMinutes,
    dailyCapacityMinutes: user.default_daily_capacity_minutes,
  });

  return { revision, overloadWarning };
};

export const completeUserRevision = async (revisionId, user, payload) => {
  assertValidUuid(revisionId, 'Revision ID');

  const recallRating = validateEnumValue(
    payload.recallRating ?? payload.recall_rating,
    'Recall rating',
    RECALL_RATINGS
  );
  const notes = optionalString(payload.notes, 'Notes', { max: 1000 });
  const todayIso = resolveTodayIso(payload.today);

  const result = await completeRevisionWithAdaptiveNext({
    revisionId,
    userId: user.id,
    recallRating,
    notes,
    computeNextSchedule: ({ completedCount, difficulty, priority, previousIntervalDays }) => {
      const { nextIntervalDays, reason } = calculateAdaptiveInterval({
        recallRating,
        completedCount,
        difficulty,
        priority,
        previousIntervalDays,
      });

      return {
        nextIntervalDays,
        nextScheduledDate: addDaysToIsoDate(todayIso, nextIntervalDays),
        reason,
      };
    },
  });

  const scheduledMinutes = await sumPendingMinutesForUserOnDate(
    user.id,
    result.adaptiveSummary.nextScheduledDate
  );

  const overloadWarning = evaluateDateOverload({
    targetDate: result.adaptiveSummary.nextScheduledDate,
    scheduledMinutesOnDate: scheduledMinutes,
    dailyCapacityMinutes: user.default_daily_capacity_minutes,
  });

  return {
    completedRevision: result.completedRevision,
    nextRevision: result.nextRevision,
    adaptiveSummary: result.adaptiveSummary,
    overloadWarning,
  };
};

export const scheduleMissingTopicsForUser = async (user, { today } = {}) => {
  const effectiveToday = resolveTodayIso(today);
  const unscheduledTopics = await findUnscheduledActiveTopicsForUser(user.id);
  const scheduledRevisions = [];

  for (const topic of unscheduledTopics) {
    const initial = getInitialRevisionSchedule(effectiveToday);
    const created = await createRevision({
      topicId: topic.id,
      scheduledDate: initial.scheduledDate,
      status: initial.status,
      intervalDays: initial.intervalDays,
    });
    scheduledRevisions.push(created);
  }

  let overloadWarning = null;
  if (scheduledRevisions.length > 0) {
    const tomorrowIso = getInitialRevisionSchedule(effectiveToday).scheduledDate;
    const scheduledMinutes = await sumPendingMinutesForUserOnDate(user.id, tomorrowIso);
    overloadWarning = evaluateDateOverload({
      targetDate: tomorrowIso,
      scheduledMinutesOnDate: scheduledMinutes,
      dailyCapacityMinutes: user.default_daily_capacity_minutes,
    });
  }

  return {
    scheduledCount: scheduledRevisions.length,
    scheduledRevisions,
    overloadWarning,
  };
};
