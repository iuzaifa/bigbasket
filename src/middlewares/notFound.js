const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

// Forward a not-found API error when no registered route matches the request.
module.exports = (req, res, next) => next(new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND));
