import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import {
  createUser,
  findUserByEmail,
  findUserById,
  updateUserProfile,
} from '../db/userQueries.js';
import { AppError } from '../utils/AppError.js';
import { normalizeEmail, parseIntegerInRange, requireString } from '../utils/validators.js';

const SALT_ROUNDS = 12;

const signAccessToken = (userId) => {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

export const registerUser = async ({ name, email, password, defaultDailyCapacityMinutes }) => {
  const cleanName = requireString(name, 'Name', { min: 2, max: 120 });
  const cleanEmail = normalizeEmail(email);

  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  const capacity =
    defaultDailyCapacityMinutes === undefined
      ? 120
      : parseIntegerInRange(defaultDailyCapacityMinutes, 'Daily capacity (minutes)', {
          min: 15,
          max: 720,
        });

  const existing = await findUserByEmail(cleanEmail);
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await createUser({
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    defaultDailyCapacityMinutes: capacity,
  });

  const token = signAccessToken(user.id);
  return { user, token };
};

export const loginUser = async ({ email, password }) => {
  const cleanEmail = normalizeEmail(email);

  if (typeof password !== 'string' || !password) {
    throw new AppError('Password is required.', 400);
  }

  const existing = await findUserByEmail(cleanEmail);
  if (!existing) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordMatch = await bcrypt.compare(password, existing.password_hash);
  if (!isPasswordMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const { password_hash: _omitted, ...user } = existing;
  const token = signAccessToken(user.id);
  return { user, token };
};

export const getCurrentUser = async (userId) => {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError('User account not found.', 404);
  }
  return user;
};

export const updateCurrentUser = async (userId, { name, defaultDailyCapacityMinutes }) => {
  const current = await getCurrentUser(userId);

  const cleanName =
    name === undefined ? current.name : requireString(name, 'Name', { min: 2, max: 120 });
  const capacity =
    defaultDailyCapacityMinutes === undefined
      ? current.default_daily_capacity_minutes
      : parseIntegerInRange(defaultDailyCapacityMinutes, 'Daily capacity (minutes)', {
          min: 15,
          max: 720,
        });

  return updateUserProfile(userId, {
    name: cleanName,
    defaultDailyCapacityMinutes: capacity,
  });
};
