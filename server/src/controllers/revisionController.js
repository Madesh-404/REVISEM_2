import {
  completeUserRevision,
  getUserRevisionsOverview,
  rescheduleUserRevision,
  scheduleMissingTopicsForUser,
  skipUserRevision,
  startUserRevision,
} from '../services/revisionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listRevisionsHandler = asyncHandler(async (req, res) => {
  const overview = await getUserRevisionsOverview(req.user, {
    planId: req.query.planId,
    today: req.query.today,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Revisions schedule retrieved.',
    data: overview,
  });
});

export const startRevisionHandler = asyncHandler(async (req, res) => {
  const revision = await startUserRevision(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Revision session started.',
    data: { revision },
  });
});

export const completeRevisionHandler = asyncHandler(async (req, res) => {
  const result = await completeUserRevision(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Revision completed and next session scheduled.',
    data: result,
  });
});

export const skipRevisionHandler = asyncHandler(async (req, res) => {
  const revision = await skipUserRevision(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Revision marked as skipped.',
    data: { revision },
  });
});

export const rescheduleRevisionHandler = asyncHandler(async (req, res) => {
  const result = await rescheduleUserRevision(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Revision rescheduled.',
    data: result,
  });
});

export const scheduleMissingHandler = asyncHandler(async (req, res) => {
  const result = await scheduleMissingTopicsForUser(req.user, {
    today: req.body?.today,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: `Scheduled ${result.scheduledCount} topic(s) for tomorrow.`,
    data: result,
  });
});
