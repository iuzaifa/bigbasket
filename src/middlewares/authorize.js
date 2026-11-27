const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

// Build middleware that permits requests only when the authenticated user's role is allowed.
module.exports =
  (...roles) =>
  // Continue the request when the current user's role matches one of the allowed roles.
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', MESSAGES.FORBIDDEN));
    }
    return next();
  };
