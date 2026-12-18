import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addDaysToIsoDate,
  buildRevisionScheduleView,
  calculateAdaptiveInterval,
  evaluateDateOverload,
  getInitialRevisionSchedule,
} from '../src/services/revisionEngine.js';

describe('Revision Engine (Pure Scheduling & Adaptive Logic)', () => {
  it('schedules initial topic revision for the following day', () => {
    const initial = getInitialRevisionSchedule('2026-12-08');
    assert.equal(initial.scheduledDate, '2026-12-09');
    assert.equal(initial.intervalDays, 1);
    assert.equal(initial.status, 'SCHEDULED');
    assert.equal(addDaysToIsoDate('2026-12-31', 1), '2027-01-01');
  });

  it('computes adaptive intervals for POOR, AVERAGE, and EXCELLENT recall', () => {
    const poor = calculateAdaptiveInterval({
      recallRating: 'POOR',
      completedCount: 4,
      difficulty: 'EASY',
      priority: 'LOW',
      previousIntervalDays: 14,
    });
    assert.equal(poor.nextIntervalDays, 1);

    const averageFirst = calculateAdaptiveInterval({
      recallRating: 'AVERAGE',
      completedCount: 1,
      difficulty: 'MEDIUM',
      priority: 'MEDIUM',
      previousIntervalDays: 1,
    });
    assert.equal(averageFirst.nextIntervalDays, 3);

    const excellentFirst = calculateAdaptiveInterval({
      recallRating: 'EXCELLENT',
      completedCount: 1,
      difficulty: 'MEDIUM',
      priority: 'MEDIUM',
      previousIntervalDays: 1,
    });
    assert.equal(excellentFirst.nextIntervalDays, 7);

    // Harder + High priority items space slightly shorter than Easy + Low priority items
    const hardHigh = calculateAdaptiveInterval({
      recallRating: 'EXCELLENT',
      completedCount: 2,
      difficulty: 'HARD',
      priority: 'HIGH',
      previousIntervalDays: 7,
    });
    const easyLow = calculateAdaptiveInterval({
      recallRating: 'EXCELLENT',
      completedCount: 2,
      difficulty: 'EASY',
      priority: 'LOW',
      previousIntervalDays: 7,
    });
    assert.ok(hardHigh.nextIntervalDays < easyLow.nextIntervalDays);
  });

  it('keeps missed items overdue, sorts by urgency, and flags overload without dropping tasks', () => {
    const revisions = [
      {
        id: '1',
        topic_name: 'Easy Topic',
        scheduled_date: '2026-12-08',
        status: 'SCHEDULED',
        difficulty: 'EASY',
        priority: 'LOW',
        estimated_minutes: 45,
      },
      {
        id: '2',
        topic_name: 'Hard High Topic',
        scheduled_date: '2026-12-08',
        status: 'IN_PROGRESS',
        difficulty: 'HARD',
        priority: 'HIGH',
        estimated_minutes: 60,
      },
      {
        id: '3',
        topic_name: 'Missed Yesterday',
        scheduled_date: '2026-12-07',
        status: 'SCHEDULED',
        difficulty: 'MEDIUM',
        priority: 'MEDIUM',
        estimated_minutes: 30,
      },
      {
        id: '4',
        topic_name: 'Upcoming Next Week',
        scheduled_date: '2026-12-12',
        status: 'SCHEDULED',
        difficulty: 'MEDIUM',
        priority: 'HIGH',
        estimated_minutes: 40,
      },
      {
        id: '5',
        topic_name: 'Already Completed',
        scheduled_date: '2026-12-08',
        status: 'COMPLETED',
        difficulty: 'EASY',
        priority: 'LOW',
        estimated_minutes: 25,
      },
    ];

    const view = buildRevisionScheduleView({
      revisions,
      dailyCapacityMinutes: 90,
      todayIso: '2026-12-08',
    });

    assert.equal(view.groups.overdue.length, 1);
    assert.equal(view.groups.overdue[0].id, '3');

    assert.equal(view.groups.today.length, 2);
    // Hard High Topic should appear before Easy Topic on the same date
    assert.equal(view.groups.today[0].id, '2');
    assert.equal(view.groups.today[1].id, '1');

    assert.equal(view.groups.upcoming.length, 1);
    assert.equal(view.groups.history.length, 1);

    // 30 (overdue) + 105 (today) = 135 min > 90 min capacity
    assert.equal(view.capacitySummary.todayTotalWorkloadMinutes, 135);
    assert.equal(view.capacitySummary.isTodayOverloaded, true);
    assert.equal(view.capacitySummary.todayExcessMinutes, 45);
    assert.ok(view.overloadWarning);

    const dateOverload = evaluateDateOverload({
      targetDate: '2026-12-09',
      scheduledMinutesOnDate: 110,
      dailyCapacityMinutes: 90,
    });
    assert.equal(dateOverload.excessMinutes, 20);
  });
});
