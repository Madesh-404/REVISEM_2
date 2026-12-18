import {
  getCurrentUser,
  loginUser,
  registerUser,
  updateCurrentUser,
} from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully.',
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged in successfully.',
    data: result,
  });
});

export const logout = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully. Discard your client access token.',
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved.',
    data: { user },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await updateCurrentUser(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully.',
    data: { user },
  });
});
