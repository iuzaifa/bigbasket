const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

module.exports = (req, res, next) => next(new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND));
