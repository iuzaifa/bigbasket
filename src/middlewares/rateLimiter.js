const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

// Create a 15-minute request limiter that reports rate-limit errors in API format.
const createLimiter = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Pass rate-limit failures through the shared error response middleware.
    handler: (req, res, next) =>
      next(new ApiError(429, 'TOO_MANY_REQUESTS', MESSAGES.TOO_MANY_REQUESTS)),
  });

module.exports = {
  general: createLimiter(100),
  login: createLimiter(10),
  passwordReset: createLimiter(5),
  emailVerification: createLimiter(5),
  imageUpload: createLimiter(20),
};
