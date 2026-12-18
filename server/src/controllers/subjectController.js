import {
  createPlanSubject,
  deleteUserSubject,
  getPlanSubjects,
  getUserSubjectById,
  updateUserSubject,
} from '../services/subjectService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listSubjectsByPlan = asyncHandler(async (req, res) => {
  const subjects = await getPlanSubjects(req.params.planId, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Subjects retrieved.',
    data: { subjects },
  });
});

export const getSubject = asyncHandler(async (req, res) => {
  const subject = await getUserSubjectById(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Subject retrieved.',
    data: { subject },
  });
});

export const createSubjectHandler = asyncHandler(async (req, res) => {
  const subject = await createPlanSubject(req.params.planId, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subject created successfully.',
    data: { subject },
  });
});

export const updateSubjectHandler = asyncHandler(async (req, res) => {
  const subject = await updateUserSubject(req.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Subject updated successfully.',
    data: { subject },
  });
});

export const deleteSubjectHandler = asyncHandler(async (req, res) => {
  await deleteUserSubject(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Subject deleted successfully.',
  });
});
