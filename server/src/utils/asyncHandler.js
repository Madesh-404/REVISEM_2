/**
 * Wraps async route/controller handlers and forwards rejections to Express error middleware.
 */
export const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};
