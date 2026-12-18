import { query } from '../config/db.js';

export const listSubjectsByPlanForUser = async (planId, userId) => {
  const result = await query(
    `
      SELECT
        s.*,
        COUNT(t.id)::INTEGER AS topic_count,
        COUNT(t.id) FILTER (WHERE t.is_completed = TRUE)::INTEGER AS completed_topic_count
      FROM subjects s
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      LEFT JOIN topics t ON t.subject_id = s.id
      WHERE s.study_plan_id = $1 AND sp.user_id = $2
      GROUP BY s.id
      ORDER BY s.created_at ASC
    `,
    [planId, userId]
  );
  return result.rows;
};

export const findSubjectByIdForUser = async (subjectId, userId) => {
  const result = await query(
    `
      SELECT
        s.*,
        sp.user_id,
        sp.title AS study_plan_title,
        sp.daily_capacity_minutes AS plan_daily_capacity_minutes,
        COUNT(t.id)::INTEGER AS topic_count,
        COUNT(t.id) FILTER (WHERE t.is_completed = TRUE)::INTEGER AS completed_topic_count
      FROM subjects s
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      LEFT JOIN topics t ON t.subject_id = s.id
      WHERE s.id = $1 AND sp.user_id = $2
      GROUP BY s.id, sp.user_id, sp.title, sp.daily_capacity_minutes
    `,
    [subjectId, userId]
  );
  return result.rows[0] || null;
};

export const createSubject = async ({ studyPlanId, name, description, color }) => {
  const result = await query(
    `
      INSERT INTO subjects (study_plan_id, name, description, color)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
    [studyPlanId, name, description, color]
  );
  return result.rows[0];
};

export const updateSubjectByIdForUser = async (subjectId, userId, { name, description, color }) => {
  const result = await query(
    `
      UPDATE subjects s
      SET name = $3,
          description = $4,
          color = $5
      FROM study_plans sp
      WHERE s.id = $1
        AND s.study_plan_id = sp.id
        AND sp.user_id = $2
      RETURNING s.*
    `,
    [subjectId, userId, name, description, color]
  );
  return result.rows[0] || null;
};

export const deleteSubjectByIdForUser = async (subjectId, userId) => {
  const result = await query(
    `
      DELETE FROM subjects s
      USING study_plans sp
      WHERE s.id = $1
        AND s.study_plan_id = sp.id
        AND sp.user_id = $2
      RETURNING s.id
    `,
    [subjectId, userId]
  );
  return result.rows[0] || null;
};
