import { getDashboardSummary } from '../services/dashboardService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboardHandler = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(req.user, {
    today: req.query.today,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard summary retrieved.',
    data: summary,
  });
});
