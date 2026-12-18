import {
  getRecentRevisionActivity,
  getTopicsNeedingAttention,
  getUserOverviewCounts,
  getUserRevisionStats,
} from '../db/dashboardQueries.js';
import { listRevisionsForUser } from '../db/revisionQueries.js';
import { listStudyPlansByUser } from '../db/studyPlanQueries.js';
import { parseOptionalDate } from '../utils/validators.js';
import {
  addDaysToIsoDate,
  buildRevisionScheduleView,
  getTodayDateString,
  toIsoDateString,
} from './revisionEngine.js';

const buildSevenDayWorkload = ({ revisions, todayIso, dailyCapacityMinutes }) => {
  const days = [];
  const minutesMap = new Map();
  const countMap = new Map();

  for (const rev of revisions) {
    if (rev.status !== 'SCHEDULED' && rev.status !== 'IN_PROGRESS') {
      continue;
    }
    const dateStr = toIsoDateString(rev.scheduled_date);
    minutesMap.set(dateStr, (minutesMap.get(dateStr) || 0) + (Number(rev.estimated_minutes) || 0));
    countMap.set(dateStr, (countMap.get(dateStr) || 0) + 1);
  }

  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDaysToIsoDate(todayIso, offset);
    const scheduledMinutes = minutesMap.get(date) || 0;
    const taskCount = countMap.get(date) || 0;
    days.push({
      date,
      isToday: offset === 0,
      scheduledMinutes,
      taskCount,
      capacityMinutes: dailyCapacityMinutes,
      isOverloaded: scheduledMinutes > dailyCapacityMinutes,
    });
  }

  return days;
};

export const getDashboardSummary = async (user, { today } = {}) => {
  const todayIso =
    (today ? parseOptionalDate(today, 'Today date') : null) || getTodayDateString();
  const dailyCapacityMinutes = user.default_daily_capacity_minutes;

  const [overview, revisionStats, revisions, activePlans, attentionTopics, recentActivity] =
    await Promise.all([
      getUserOverviewCounts(user.id),
      getUserRevisionStats(user.id),
      listRevisionsForUser(user.id),
      listStudyPlansByUser(user.id, { archived: false }),
      getTopicsNeedingAttention(user.id, todayIso, 5),
      getRecentRevisionActivity(user.id, 8),
    ]);

  const scheduleView = buildRevisionScheduleView({
    revisions,
    dailyCapacityMinutes,
    todayIso,
  });

  const workload7Days = buildSevenDayWorkload({
    revisions,
    todayIso,
    dailyCapacityMinutes,
  });

  const progressPercent =
    overview.total_topics > 0
      ? Math.round((overview.completed_topics / overview.total_topics) * 100)
      : 0;

  return {
    todayIso,
    overview: {
      totalPlans: overview.total_plans,
      activePlans: overview.active_plans,
      totalSubjects: overview.total_subjects,
      totalTopics: overview.total_topics,
      completedTopics: overview.completed_topics,
      progressPercent,
    },
    revisionSummary: {
      todayCount: scheduleView.groups.today.length,
      overdueCount: scheduleView.groups.overdue.length,
      upcomingCount: scheduleView.groups.upcoming.length,
      completedCount: revisionStats.completed_revisions,
      skippedCount: revisionStats.skipped_revisions,
      inProgressCount: revisionStats.in_progress_revisions,
      recallBreakdown: {
        poor: revisionStats.poor_recall_count,
        average: revisionStats.average_recall_count,
        excellent: revisionStats.excellent_recall_count,
      },
    },
    capacitySummary: scheduleView.capacitySummary,
    overloadWarning: scheduleView.overloadWarning,
    workload7Days,
    todayQueue: scheduleView.groups.today.slice(0, 5),
    overdueQueue: scheduleView.groups.overdue.slice(0, 5),
    upcomingQueue: scheduleView.groups.upcoming.slice(0, 5),
    attentionTopics,
    recentActivity,
    activePlans: activePlans.slice(0, 6),
  };
};
