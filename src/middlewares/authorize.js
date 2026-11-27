const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

module.exports =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', MESSAGES.FORBIDDEN));
    }
    return next();
  };
