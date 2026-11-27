const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

const createLimiter = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new ApiError(429, 'TOO_MANY_REQUESTS', MESSAGES.TOO_MANY_REQUESTS)),
  });

module.exports = {
  general: createLimiter(100),
  login: createLimiter(10),
  passwordReset: createLimiter(5),
  emailVerification: createLimiter(5),
};
