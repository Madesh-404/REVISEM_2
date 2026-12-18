import {
  createUserStudyPlan,
  deleteUserStudyPlan,
  getUserStudyPlanById,
  getUserStudyPlans,
  updateUserStudyPlan,
} from '../services/studyPlanService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listStudyPlans = asyncHandler(async (req, res) => {
  const plans = await getUserStudyPlans(req.user.id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Study plans retrieved.',
    data: { plans },
  });
});

export const getStudyPlan = asyncHandler(async (req, res) => {
  const plan = await getUserStudyPlanById(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Study plan retrieved.',
    data: { plan },
  });
});

export const createStudyPlanHandler = asyncHandler(async (req, res) => {
  const plan = await createUserStudyPlan(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Study plan created successfully.',
    data: { plan },
  });
});

export const updateStudyPlanHandler = asyncHandler(async (req, res) => {
  const plan = await updateUserStudyPlan(req.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Study plan updated successfully.',
    data: { plan },
  });
});

export const deleteStudyPlanHandler = asyncHandler(async (req, res) => {
  await deleteUserStudyPlan(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Study plan deleted successfully.',
  });
});
