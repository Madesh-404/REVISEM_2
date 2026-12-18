import { query } from '../config/db.js';

export const listStudyPlansByUser = async (userId, { archived } = {}) => {
  const params = [userId];
  let archiveFilter = '';

  if (archived === true || archived === false) {
    params.push(archived);
    archiveFilter = `AND sp.is_archived = $${params.length}`;
  }

  const result = await query(
    `
      SELECT
        sp.*,
        COUNT(DISTINCT s.id)::INTEGER AS subject_count,
        COUNT(DISTINCT t.id)::INTEGER AS topic_count,
        COUNT(DISTINCT t.id) FILTER (WHERE t.is_completed = TRUE)::INTEGER AS completed_topic_count
      FROM study_plans sp
      LEFT JOIN subjects s ON s.study_plan_id = sp.id
      LEFT JOIN topics t ON t.subject_id = s.id
      WHERE sp.user_id = $1 ${archiveFilter}
      GROUP BY sp.id
      ORDER BY sp.is_archived ASC, sp.created_at DESC
    `,
    params
  );
  return result.rows;
};

export const findStudyPlanByIdForUser = async (planId, userId) => {
  const result = await query(
    `
      SELECT
        sp.*,
        COUNT(DISTINCT s.id)::INTEGER AS subject_count,
        COUNT(DISTINCT t.id)::INTEGER AS topic_count,
        COUNT(DISTINCT t.id) FILTER (WHERE t.is_completed = TRUE)::INTEGER AS completed_topic_count
      FROM study_plans sp
      LEFT JOIN subjects s ON s.study_plan_id = sp.id
      LEFT JOIN topics t ON t.subject_id = s.id
      WHERE sp.id = $1 AND sp.user_id = $2
      GROUP BY sp.id
    `,
    [planId, userId]
  );
  return result.rows[0] || null;
};

export const createStudyPlan = async ({
  userId,
  title,
  description,
  targetDate,
  dailyCapacityMinutes,
}) => {
  const result = await query(
    `
      INSERT INTO study_plans (user_id, title, description, target_date, daily_capacity_minutes)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `,
    [userId, title, description, targetDate, dailyCapacityMinutes]
  );
  return result.rows[0];
};

export const updateStudyPlanByIdForUser = async (
  planId,
  userId,
  { title, description, targetDate, dailyCapacityMinutes, isArchived }
) => {
  const result = await query(
    `
      UPDATE study_plans
      SET title = $3,
          description = $4,
          target_date = $5,
          daily_capacity_minutes = $6,
          is_archived = $7
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `,
    [planId, userId, title, description, targetDate, dailyCapacityMinutes, isArchived]
  );
  return result.rows[0] || null;
};

export const deleteStudyPlanByIdForUser = async (planId, userId) => {
  const result = await query(
    `
      DELETE FROM study_plans
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `,
    [planId, userId]
  );
  return result.rows[0] || null;
};
