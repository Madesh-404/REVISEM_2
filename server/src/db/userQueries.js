import { query } from '../config/db.js';

const PUBLIC_USER_COLUMNS = `
  id,
  name,
  email,
  default_daily_capacity_minutes,
  created_at,
  updated_at
`;

export const createUser = async ({ name, email, passwordHash, defaultDailyCapacityMinutes }) => {
  const result = await query(
    `
      INSERT INTO users (name, email, password_hash, default_daily_capacity_minutes)
      VALUES ($1, $2, $3, $4)
      RETURNING ${PUBLIC_USER_COLUMNS}
    `,
    [name, email, passwordHash, defaultDailyCapacityMinutes]
  );
  return result.rows[0];
};

export const findUserByEmail = async (email) => {
  const result = await query(
    `
      SELECT ${PUBLIC_USER_COLUMNS}, password_hash
      FROM users
      WHERE email = $1
    `,
    [email]
  );
  return result.rows[0] || null;
};

export const findUserById = async (id) => {
  const result = await query(
    `
      SELECT ${PUBLIC_USER_COLUMNS}
      FROM users
      WHERE id = $1
    `,
    [id]
  );
  return result.rows[0] || null;
};

export const updateUserProfile = async (id, { name, defaultDailyCapacityMinutes }) => {
  const result = await query(
    `
      UPDATE users
      SET name = $2,
          default_daily_capacity_minutes = $3
      WHERE id = $1
      RETURNING ${PUBLIC_USER_COLUMNS}
    `,
    [id, name, defaultDailyCapacityMinutes]
  );
  return result.rows[0] || null;
};
