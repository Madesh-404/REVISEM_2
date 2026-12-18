import pg from 'pg';
import { env } from './env.js';

const { Pool, types } = pg;

// Keep PostgreSQL DATE (OID 1082) columns as YYYY-MM-DD strings without local-timezone shifts.
types.setTypeParser(1082, (value) => value);

const shouldUseSsl = (connectionString) => {
  if (!connectionString) {
    return false;
  }

  return (
    connectionString.includes('neon.tech') ||
    connectionString.includes('sslmode=require') ||
    env.nodeEnv === 'production'
  );
};

let pool = null;

/**
 * Returns the shared PostgreSQL connection pool.
 * Throws a clear configuration error if DATABASE_URL has not been set yet.
 */
export const getPool = () => {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not configured in server/.env');
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.databaseUrl,
      ssl: shouldUseSsl(env.databaseUrl) ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    pool.on('error', (error) => {
      console.error('Unexpected PostgreSQL pool error:', error.message);
    });
  }

  return pool;
};

/**
 * Executes a parameterized SQL query against the connection pool.
 */
export const query = async (text, params = []) => {
  const activePool = getPool();
  return activePool.query(text, params);
};

/**
 * Verifies database connectivity for health checks and startup diagnostics.
 */
export const checkDatabaseConnection = async () => {
  const result = await query('SELECT NOW() AS server_time');
  return {
    connected: true,
    serverTime: result.rows[0].server_time,
  };
};

/**
 * Gracefully closes the connection pool on server shutdown.
 */
export const closePool = async () => {
  if (pool) {
    await pool.end();
    pool = null;
  }
};
