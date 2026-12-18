import { query } from '../config/db.js';

export const listTopicsBySubjectForUser = async (subjectId, userId) => {
  const result = await query(
    `
      SELECT
        t.*,
        s.name AS subject_name,
        s.study_plan_id
      FROM topics t
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE t.subject_id = $1 AND sp.user_id = $2
      ORDER BY t.is_completed ASC, t.created_at DESC
    `,
    [subjectId, userId]
  );
  return result.rows;
};

export const findTopicByIdForUser = async (topicId, userId) => {
  const result = await query(
    `
      SELECT
        t.*,
        s.name AS subject_name,
        s.study_plan_id,
        sp.title AS study_plan_title
      FROM topics t
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE t.id = $1 AND sp.user_id = $2
    `,
    [topicId, userId]
  );
  return result.rows[0] || null;
};

export const createTopic = async ({
  subjectId,
  name,
  description,
  difficulty,
  priority,
  estimatedMinutes,
  isCompleted,
}) => {
  const result = await query(
    `
      INSERT INTO topics (
        subject_id,
        name,
        description,
        difficulty,
        priority,
        estimated_minutes,
        is_completed,
        completed_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, CASE WHEN $7 THEN NOW() ELSE NULL END)
      RETURNING *
    `,
    [subjectId, name, description, difficulty, priority, estimatedMinutes, isCompleted]
  );
  return result.rows[0];
};

export const updateTopicByIdForUser = async (
  topicId,
  userId,
  { name, description, difficulty, priority, estimatedMinutes, isCompleted }
) => {
  const result = await query(
    `
      UPDATE topics t
      SET name = $3,
          description = $4,
          difficulty = $5,
          priority = $6,
          estimated_minutes = $7,
          is_completed = $8,
          completed_at = CASE
            WHEN $8 = TRUE AND t.is_completed = FALSE THEN NOW()
            WHEN $8 = FALSE THEN NULL
            ELSE t.completed_at
          END
      FROM subjects s
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE t.id = $1
        AND t.subject_id = s.id
        AND sp.user_id = $2
      RETURNING t.*
    `,
    [topicId, userId, name, description, difficulty, priority, estimatedMinutes, isCompleted]
  );
  return result.rows[0] || null;
};

export const deleteTopicByIdForUser = async (topicId, userId) => {
  const result = await query(
    `
      DELETE FROM topics t
      USING subjects s, study_plans sp
      WHERE t.id = $1
        AND t.subject_id = s.id
        AND s.study_plan_id = sp.id
        AND sp.user_id = $2
      RETURNING t.id
    `,
    [topicId, userId]
  );
  return result.rows[0] || null;
};
