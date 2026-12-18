import { env } from '../config/env.js';

/**
 * Handles requests that do not match any registered API route.
 */
export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Centralized Express error handler returning consistent JSON error payloads.
 */
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Request failed.';

  // Handle malformed JSON request bodies from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON request body.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier or parameter format.';
  } else if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with these unique details already exists.';
  }

  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.message);
  }

  const response = {
    success: false,
    message:
      isServerError && env.nodeEnv === 'production'
        ? 'An unexpected internal server error occurred.'
        : message,
  };

  if (err.details) {
    response.details = err.details;
  }

  if (env.nodeEnv === 'development' && isServerError) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
