const DIFFICULTY_WEIGHT = {
  EASY: 3,
  MEDIUM: 6,
  HARD: 9,
};

const PRIORITY_WEIGHT = {
  LOW: 10,
  MEDIUM: 20,
  HIGH: 30,
};

const DIFFICULTY_INTERVAL_FACTOR = {
  EASY: 1.2,
  MEDIUM: 1.0,
  HARD: 0.85,
};

const PRIORITY_INTERVAL_FACTOR = {
  LOW: 1.1,
  MEDIUM: 1.0,
  HIGH: 0.9,
};

/**
 * Returns today's calendar date formatted as YYYY-MM-DD.
 */
export const getTodayDateString = (now = new Date()) => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Normalizes a Date object or ISO timestamp/date string to YYYY-MM-DD.
 */
export const toIsoDateString = (value) => {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
};

/**
 * Adds a signed integer number of days to a YYYY-MM-DD string in UTC to avoid DST shifts.
 */
export const addDaysToIsoDate = (isoDate, days) => {
  const date = new Date(`${toIsoDateString(isoDate)}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * Computes initial revision date for a newly created topic (always tomorrow).
 */
export const getInitialRevisionSchedule = (todayIso = getTodayDateString()) => {
  return {
    scheduledDate: addDaysToIsoDate(todayIso, 1),
    intervalDays: 1,
    status: 'SCHEDULED',
  };
};

/**
 * Adaptive interval calculator based on recall performance, revision history,
 * topic difficulty, priority, and previous interval.
 */
export const calculateAdaptiveInterval = ({
  recallRating,
  completedCount = 1,
  difficulty = 'MEDIUM',
  priority = 'MEDIUM',
  previousIntervalDays = 1,
}) => {
  const normalizedRecall = String(recallRating || '').toUpperCase();
  const safePrev = Math.max(1, Number(previousIntervalDays) || 1);
  const safeCount = Math.max(1, Number(completedCount) || 1);
  const diffFactor = DIFFICULTY_INTERVAL_FACTOR[difficulty] ?? 1.0;
  const prioFactor = PRIORITY_INTERVAL_FACTOR[priority] ?? 1.0;

  if (normalizedRecall === 'POOR') {
    return {
      nextIntervalDays: 1,
      reason: 'Poor recall schedules the next revision for tomorrow to reinforce retention.',
    };
  }

  if (normalizedRecall === 'AVERAGE') {
    const base = safeCount <= 1 ? 3 : Math.max(3, Math.round(safePrev * 1.4));
    const adjusted = Math.round(base * (diffFactor === 1.2 ? 1.15 : diffFactor) * prioFactor);
    const nextIntervalDays = Math.max(2, Math.min(60, adjusted));
    return {
      nextIntervalDays,
      reason: 'Average recall applies a moderate spacing interval adjusted for difficulty and priority.',
    };
  }

  if (normalizedRecall === 'EXCELLENT') {
    const base = safeCount <= 1 ? 7 : Math.max(7, Math.round(safePrev * 2.0));
    const adjusted = Math.round(base * diffFactor * prioFactor);
    const nextIntervalDays = Math.max(4, Math.min(90, adjusted));
    return {
      nextIntervalDays,
      reason: 'Excellent recall expands the spacing interval while accounting for difficulty and priority.',
    };
  }

  throw new Error(`Unsupported recall rating: ${recallRating}`);
};

/**
 * Computes urgency score so higher priority and harder topics appear earlier.
 */
export const computeUrgencyScore = (revision) => {
  const priorityScore = PRIORITY_WEIGHT[revision.priority] ?? PRIORITY_WEIGHT.MEDIUM;
  const difficultyScore = DIFFICULTY_WEIGHT[revision.difficulty] ?? DIFFICULTY_WEIGHT.MEDIUM;
  return priorityScore + difficultyScore;
};

/**
 * Sorts pending revisions by scheduled date ascending, then urgency score descending.
 */
export const sortPendingRevisions = (revisions) => {
  return [...revisions].sort((a, b) => {
    const dateA = toIsoDateString(a.scheduled_date);
    const dateB = toIsoDateString(b.scheduled_date);
    if (dateA !== dateB) {
      return dateA.localeCompare(dateB);
    }
    const scoreDiff = computeUrgencyScore(b) - computeUrgencyScore(a);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }
    return String(a.topic_name || '').localeCompare(String(b.topic_name || ''));
  });
};

/**
 * Groups revisions into overdue, today, upcoming, and history, while computing
 * daily capacity metrics and overload warnings without dropping scheduled items.
 */
export const buildRevisionScheduleView = ({
  revisions,
  dailyCapacityMinutes,
  todayIso = getTodayDateString(),
}) => {
  const capacity = Math.max(15, Number(dailyCapacityMinutes) || 120);
  const overdue = [];
  const today = [];
  const upcoming = [];
  const history = [];

  const minutesByDate = new Map();

  for (const rev of revisions) {
    const dateStr = toIsoDateString(rev.scheduled_date);
    const estimated = Number(rev.estimated_minutes) || 0;
    const isPending = rev.status === 'SCHEDULED' || rev.status === 'IN_PROGRESS';

    if (!isPending) {
      history.push(rev);
      continue;
    }

    minutesByDate.set(dateStr, (minutesByDate.get(dateStr) || 0) + estimated);

    if (dateStr < todayIso) {
      overdue.push(rev);
    } else if (dateStr === todayIso) {
      today.push(rev);
    } else {
      upcoming.push(rev);
    }
  }

  const overdueSorted = sortPendingRevisions(overdue);
  const todaySorted = sortPendingRevisions(today);
  const upcomingSorted = sortPendingRevisions(upcoming);

  const overdueMinutes = overdueSorted.reduce(
    (sum, item) => sum + (Number(item.estimated_minutes) || 0),
    0
  );
  const todayScheduledMinutes = todaySorted.reduce(
    (sum, item) => sum + (Number(item.estimated_minutes) || 0),
    0
  );
  const todayTotalWorkloadMinutes = overdueMinutes + todayScheduledMinutes;

  const overloadedDates = [];
  for (const [date, scheduledMinutes] of [...minutesByDate.entries()].sort((a, b) =>
    a[0].localeCompare(b[0])
  )) {
    if (date >= todayIso && scheduledMinutes > capacity) {
      overloadedDates.push({
        date,
        scheduledMinutes,
        capacityMinutes: capacity,
        excessMinutes: scheduledMinutes - capacity,
      });
    }
  }

  const isTodayOverloaded = todayTotalWorkloadMinutes > capacity;
  const todayExcessMinutes = Math.max(0, todayTotalWorkloadMinutes - capacity);

  let overloadWarning = null;
  if (isTodayOverloaded || overloadedDates.length > 0) {
    overloadWarning = {
      isOverloaded: true,
      message: isTodayOverloaded
        ? `Today's workload (${todayTotalWorkloadMinutes} min, including overdue items) exceeds your ${capacity} min daily capacity by ${todayExcessMinutes} min. Existing schedules are preserved.`
        : `${overloadedDates.length} upcoming day(s) exceed your ${capacity} min daily capacity. Existing schedules are preserved.`,
      todayExcessMinutes,
      overloadedDates,
    };
  }

  return {
    todayIso,
    groups: {
      overdue: overdueSorted,
      today: todaySorted,
      upcoming: upcomingSorted,
      history,
    },
    capacitySummary: {
      dailyCapacityMinutes: capacity,
      overdueMinutes,
      todayScheduledMinutes,
      todayTotalWorkloadMinutes,
      isTodayOverloaded,
      todayExcessMinutes,
      overloadedDates,
    },
    overloadWarning,
  };
};

/**
 * Evaluates whether a single target date exceeds capacity.
 */
export const evaluateDateOverload = ({
  targetDate,
  scheduledMinutesOnDate,
  dailyCapacityMinutes,
}) => {
  const scheduled = Number(scheduledMinutesOnDate) || 0;
  const capacity = Math.max(15, Number(dailyCapacityMinutes) || 120);
  if (scheduled <= capacity) {
    return null;
  }

  const excessMinutes = scheduled - capacity;
  return {
    isOverloaded: true,
    date: toIsoDateString(targetDate),
    scheduledMinutes: scheduled,
    capacityMinutes: capacity,
    excessMinutes,
    message: `${toIsoDateString(targetDate)} now has ${scheduled} min scheduled, exceeding your ${capacity} min daily capacity by ${excessMinutes} min.`,
  };
};
