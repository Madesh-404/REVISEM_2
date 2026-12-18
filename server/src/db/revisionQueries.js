import { getPool, query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export const listRevisionsForUser = async (
  userId,
  { planId = null, includeArchivedPlans = false } = {}
) => {
  const params = [userId];
  const conditions = ['sp.user_id = $1'];

  if (!includeArchivedPlans) {
    conditions.push('sp.is_archived = FALSE');
  }

  if (planId) {
    params.push(planId);
    conditions.push(`sp.id = $${params.length}`);
  }

  const result = await query(
    `
      SELECT
        r.*,
        t.name AS topic_name,
        t.description AS topic_description,
        t.difficulty,
        t.priority,
        t.estimated_minutes,
        t.is_completed AS topic_is_completed,
        s.id AS subject_id,
        s.name AS subject_name,
        s.color AS subject_color,
        sp.id AS study_plan_id,
        sp.title AS study_plan_title,
        sp.daily_capacity_minutes AS plan_daily_capacity_minutes
      FROM revisions r
      INNER JOIN topics t ON t.id = r.topic_id
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY r.scheduled_date ASC, r.created_at DESC
    `,
    params
  );

  return result.rows;
};

export const findRevisionByIdForUser = async (revisionId, userId) => {
  const result = await query(
    `
      SELECT
        r.*,
        t.name AS topic_name,
        t.description AS topic_description,
        t.difficulty,
        t.priority,
        t.estimated_minutes,
        s.id AS subject_id,
        s.name AS subject_name,
        s.color AS subject_color,
        sp.id AS study_plan_id,
        sp.title AS study_plan_title,
        sp.daily_capacity_minutes AS plan_daily_capacity_minutes
      FROM revisions r
      INNER JOIN topics t ON t.id = r.topic_id
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE r.id = $1 AND sp.user_id = $2
    `,
    [revisionId, userId]
  );

  return result.rows[0] || null;
};

export const createRevision = async ({
  topicId,
  scheduledDate,
  status = 'SCHEDULED',
  intervalDays = 1,
}) => {
  const result = await query(
    `
      INSERT INTO revisions (topic_id, scheduled_date, status, interval_days)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
    [topicId, scheduledDate, status, intervalDays]
  );
  return result.rows[0];
};

export const sumPendingMinutesForUserOnDate = async (
  userId,
  dateIso,
  { planId = null } = {}
) => {
  const params = [userId, dateIso];
  let planClause = '';

  if (planId) {
    params.push(planId);
    planClause = `AND sp.id = $${params.length}`;
  }

  const result = await query(
    `
      SELECT COALESCE(SUM(t.estimated_minutes), 0)::INTEGER AS total_minutes
      FROM revisions r
      INNER JOIN topics t ON t.id = r.topic_id
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE sp.user_id = $1
        AND sp.is_archived = FALSE
        AND r.scheduled_date = $2
        AND r.status IN ('SCHEDULED', 'IN_PROGRESS')
        ${planClause}
    `,
    params
  );

  return result.rows[0]?.total_minutes || 0;
};

export const updateRevisionStatusForUser = async (revisionId, userId, { status }) => {
  const result = await query(
    `
      UPDATE revisions r
      SET status = $3
      FROM topics t
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE r.id = $1
        AND r.topic_id = t.id
        AND sp.user_id = $2
      RETURNING r.*
    `,
    [revisionId, userId, status]
  );

  return result.rows[0] || null;
};

export const rescheduleRevisionForUser = async (revisionId, userId, { scheduledDate }) => {
  const result = await query(
    `
      UPDATE revisions r
      SET scheduled_date = $3,
          status = 'SCHEDULED'
      FROM topics t
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE r.id = $1
        AND r.topic_id = t.id
        AND sp.user_id = $2
      RETURNING r.*
    `,
    [revisionId, userId, scheduledDate]
  );

  return result.rows[0] || null;
};

export const findUnscheduledActiveTopicsForUser = async (userId) => {
  const result = await query(
    `
      SELECT
        t.*,
        sp.id AS study_plan_id,
        sp.daily_capacity_minutes AS plan_daily_capacity_minutes
      FROM topics t
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE sp.user_id = $1
        AND sp.is_archived = FALSE
        AND t.is_completed = FALSE
        AND NOT EXISTS (
          SELECT 1
          FROM revisions r
          WHERE r.topic_id = t.id
            AND r.status IN ('SCHEDULED', 'IN_PROGRESS')
        )
      ORDER BY t.created_at ASC
    `,
    [userId]
  );

  return result.rows;
};

export const completeRevisionWithAdaptiveNext = async ({
  revisionId,
  userId,
  recallRating,
  notes = '',
  computeNextSchedule,
}) => {
  const client = await getPool().connect();

  try {
    await client.query('BEGIN');

    const lockRes = await client.query(
      `
        SELECT
          r.*,
          t.difficulty,
          t.priority,
          t.estimated_minutes,
          sp.id AS study_plan_id,
          sp.daily_capacity_minutes AS plan_daily_capacity_minutes
        FROM revisions r
        INNER JOIN topics t ON t.id = r.topic_id
        INNER JOIN subjects s ON s.id = t.subject_id
        INNER JOIN study_plans sp ON sp.id = s.study_plan_id
        WHERE r.id = $1 AND sp.user_id = $2
        FOR UPDATE OF r
      `,
      [revisionId, userId]
    );

    const existing = lockRes.rows[0];
    if (!existing) {
      throw new AppError('Revision not found.', 404);
    }

    if (existing.status !== 'SCHEDULED' && existing.status !== 'IN_PROGRESS') {
      throw new AppError(
        `Cannot complete a revision with status ${existing.status}.`,
        400
      );
    }

    const completedRes = await client.query(
      `
        UPDATE revisions
        SET status = 'COMPLETED',
            completed_at = NOW(),
            recall_rating = $2,
            notes = $3
        WHERE id = $1
        RETURNING *
      `,
      [revisionId, recallRating, notes]
    );

    const countRes = await client.query(
      `
        SELECT COUNT(*)::INTEGER AS completed_count
        FROM revisions
        WHERE topic_id = $1 AND status = 'COMPLETED'
      `,
      [existing.topic_id]
    );

    const completedCount = countRes.rows[0]?.completed_count || 1;
    const nextPlan = computeNextSchedule({
      completedCount,
      difficulty: existing.difficulty,
      priority: existing.priority,
      previousIntervalDays: existing.interval_days,
    });

    const nextRes = await client.query(
      `
        INSERT INTO revisions (topic_id, scheduled_date, status, interval_days)
        VALUES ($1, $2, 'SCHEDULED', $3)
        RETURNING *
      `,
      [existing.topic_id, nextPlan.nextScheduledDate, nextPlan.nextIntervalDays]
    );

    await client.query('COMMIT');

    return {
      completedRevision: completedRes.rows[0],
      nextRevision: nextRes.rows[0],
      studyPlanId: existing.study_plan_id,
      planDailyCapacityMinutes: existing.plan_daily_capacity_minutes,
      adaptiveSummary: {
        completedCount,
        recallRating,
        nextIntervalDays: nextPlan.nextIntervalDays,
        nextScheduledDate: nextPlan.nextScheduledDate,
        reason: nextPlan.reason,
      },
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
