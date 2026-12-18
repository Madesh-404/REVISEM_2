import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { findUserById } from '../db/userQueries.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the Bearer JWT and attaches the authenticated user to req.user.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    throw new AppError('Invalid or expired authentication token.', 401);
  }

  const user = await findUserById(decoded.sub);
  if (!user) {
    throw new AppError('User associated with this token no longer exists.', 401);
  }

  req.user = user;
  next();
});
