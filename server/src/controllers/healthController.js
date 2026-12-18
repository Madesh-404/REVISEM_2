import { checkDatabaseConnection } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/health
 * Reports Express server status and live PostgreSQL connectivity.
 */
export const getHealthStatus = asyncHandler(async (req, res) => {
  let database = {
    status: 'disconnected',
    serverTime: null,
    error: null,
  };

  try {
    const dbCheck = await checkDatabaseConnection();
    database = {
      status: 'connected',
      serverTime: dbCheck.serverTime,
      error: null,
    };
  } catch (error) {
    database = {
      status: 'disconnected',
      serverTime: null,
      error: error.message,
    };
  }

  const isHealthy = database.status === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? 'REVISEM API and PostgreSQL database are healthy.'
      : 'REVISEM API is running, but PostgreSQL is not connected.',
    data: {
      service: 'revisem-api',
      server: 'running',
      database,
      timestamp: new Date().toISOString(),
    },
  });
});
