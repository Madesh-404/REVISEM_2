import { query } from '../config/db.js';

export const getUserOverviewCounts = async (userId) => {
  const result = await query(
    `
      SELECT
        COUNT(DISTINCT sp.id)::INTEGER AS total_plans,
        COUNT(DISTINCT sp.id) FILTER (WHERE sp.is_archived = FALSE)::INTEGER AS active_plans,
        COUNT(DISTINCT s.id)::INTEGER AS total_subjects,
        COUNT(DISTINCT t.id)::INTEGER AS total_topics,
        COUNT(DISTINCT t.id) FILTER (WHERE t.is_completed = TRUE)::INTEGER AS completed_topics
      FROM study_plans sp
      LEFT JOIN subjects s ON s.study_plan_id = sp.id
      LEFT JOIN topics t ON t.subject_id = s.id
      WHERE sp.user_id = $1
    `,
    [userId]
  );

  return (
    result.rows[0] || {
      total_plans: 0,
      active_plans: 0,
      total_subjects: 0,
      total_topics: 0,
      completed_topics: 0,
    }
  );
};

export const getUserRevisionStats = async (userId) => {
  const result = await query(
    `
      SELECT
        COUNT(r.id)::INTEGER AS total_revisions,
        COUNT(r.id) FILTER (WHERE r.status = 'COMPLETED')::INTEGER AS completed_revisions,
        COUNT(r.id) FILTER (WHERE r.status = 'SKIPPED')::INTEGER AS skipped_revisions,
        COUNT(r.id) FILTER (WHERE r.status = 'IN_PROGRESS')::INTEGER AS in_progress_revisions,
        COUNT(r.id) FILTER (WHERE r.status = 'COMPLETED' AND r.recall_rating = 'POOR')::INTEGER AS poor_recall_count,
        COUNT(r.id) FILTER (WHERE r.status = 'COMPLETED' AND r.recall_rating = 'AVERAGE')::INTEGER AS average_recall_count,
        COUNT(r.id) FILTER (WHERE r.status = 'COMPLETED' AND r.recall_rating = 'EXCELLENT')::INTEGER AS excellent_recall_count
      FROM revisions r
      INNER JOIN topics t ON t.id = r.topic_id
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE sp.user_id = $1 AND sp.is_archived = FALSE
    `,
    [userId]
  );

  return (
    result.rows[0] || {
      total_revisions: 0,
      completed_revisions: 0,
      skipped_revisions: 0,
      in_progress_revisions: 0,
      poor_recall_count: 0,
      average_recall_count: 0,
      excellent_recall_count: 0,
    }
  );
};

export const getTopicsNeedingAttention = async (userId, todayIso, limit = 5) => {
  const result = await query(
    `
      WITH topic_revision_summary AS (
        SELECT
          t.id AS topic_id,
          t.name AS topic_name,
          t.difficulty,
          t.priority,
          t.estimated_minutes,
          s.name AS subject_name,
          s.color AS subject_color,
          sp.id AS study_plan_id,
          sp.title AS study_plan_title,
          COUNT(r.id) FILTER (WHERE r.status = 'COMPLETED' AND r.recall_rating = 'POOR')::INTEGER AS poor_count,
          COUNT(r.id) FILTER (WHERE r.status IN ('SCHEDULED', 'IN_PROGRESS') AND r.scheduled_date < $2)::INTEGER AS overdue_count,
          (
            SELECT r2.recall_rating
            FROM revisions r2
            WHERE r2.topic_id = t.id AND r2.status = 'COMPLETED'
            ORDER BY r2.completed_at DESC NULLS LAST, r2.updated_at DESC
            LIMIT 1
          ) AS latest_recall_rating
        FROM topics t
        INNER JOIN subjects s ON s.id = t.subject_id
        INNER JOIN study_plans sp ON sp.id = s.study_plan_id
        LEFT JOIN revisions r ON r.topic_id = t.id
        WHERE sp.user_id = $1
          AND sp.is_archived = FALSE
          AND t.is_completed = FALSE
        GROUP BY t.id, s.id, sp.id
      )
      SELECT *
      FROM topic_revision_summary
      WHERE poor_count > 0
         OR overdue_count > 0
         OR (latest_recall_rating = 'AVERAGE' AND difficulty = 'HARD')
      ORDER BY
        overdue_count DESC,
        poor_count DESC,
        CASE priority WHEN 'HIGH' THEN 3 WHEN 'MEDIUM' THEN 2 ELSE 1 END DESC,
        CASE difficulty WHEN 'HARD' THEN 3 WHEN 'MEDIUM' THEN 2 ELSE 1 END DESC
      LIMIT $3
    `,
    [userId, todayIso, limit]
  );

  return result.rows;
};

export const getRecentRevisionActivity = async (userId, limit = 8) => {
  const result = await query(
    `
      SELECT
        r.id,
        r.status,
        r.recall_rating,
        r.scheduled_date,
        r.completed_at,
        r.interval_days,
        r.updated_at,
        t.name AS topic_name,
        t.estimated_minutes,
        s.name AS subject_name,
        s.color AS subject_color,
        sp.id AS study_plan_id,
        sp.title AS study_plan_title
      FROM revisions r
      INNER JOIN topics t ON t.id = r.topic_id
      INNER JOIN subjects s ON s.id = t.subject_id
      INNER JOIN study_plans sp ON sp.id = s.study_plan_id
      WHERE sp.user_id = $1 AND sp.is_archived = FALSE
      ORDER BY r.updated_at DESC
      LIMIT $2
    `,
    [userId, limit]
  );

  return result.rows;
};
