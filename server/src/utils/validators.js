import { AppError } from './AppError.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const assertValidUuid = (value, label = 'Resource ID') => {
  if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new AppError(`${label} must be a valid UUID.`, 400);
  }
  return value;
};

export const normalizeEmail = (value) => {
  if (typeof value !== 'string' || !EMAIL_REGEX.test(value.trim())) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  return value.trim().toLowerCase();
};

export const requireString = (value, fieldName, { min = 1, max = 255 } = {}) => {
  if (typeof value !== 'string') {
    throw new AppError(`${fieldName} is required.`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw new AppError(`${fieldName} must be at least ${min} character(s).`, 400);
  }
  if (trimmed.length > max) {
    throw new AppError(`${fieldName} must not exceed ${max} characters.`, 400);
  }
  return trimmed;
};

export const optionalString = (value, fieldName, { max = 2000 } = {}) => {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new AppError(`${fieldName} must be text.`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw new AppError(`${fieldName} must not exceed ${max} characters.`, 400);
  }
  return trimmed;
};

export const parseIntegerInRange = (value, fieldName, { min, max }) => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new AppError(`${fieldName} must be an integer between ${min} and ${max}.`, 400);
  }
  return parsed;
};

export const parseOptionalDate = (value, fieldName = 'Date') => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    throw new AppError(`${fieldName} must be formatted as YYYY-MM-DD.`, 400);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new AppError(`${fieldName} is not a valid calendar date.`, 400);
  }
  return value;
};

export const validateEnumValue = (value, fieldName, allowedValues) => {
  if (typeof value !== 'string') {
    throw new AppError(`${fieldName} must be one of: ${allowedValues.join(', ')}.`, 400);
  }
  const normalized = value.trim().toUpperCase();
  if (!allowedValues.includes(normalized)) {
    throw new AppError(`${fieldName} must be one of: ${allowedValues.join(', ')}.`, 400);
  }
  return normalized;
};

export const validateHexColor = (value, fallback = '#4f46e5') => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (typeof value !== 'string' || !HEX_COLOR_REGEX.test(value.trim())) {
    throw new AppError('Color must be a valid 6-digit hex code (e.g. #4f46e5).', 400);
  }
  return value.trim().toLowerCase();
};
