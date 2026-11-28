const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const config = require('../config');
const { MESSAGES } = require('../constants');

// Convert known application, validation, and database errors into consistent API responses.
module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = MESSAGES.INTERNAL_ERROR;
  let details;

  if (error instanceof ApiError) {
    status = error.status;
    code = error.error;
    message = error.message;
    details = error.details;
  } else if (error instanceof mongoose.Error.ValidationError) {
    status = 422;
    code = 'VALIDATION_ERROR';
    message = MESSAGES.VALIDATION_ERROR;
    details = Object.values(error.errors).map(
      // Expose each failed model field as a concise validation detail.
      (item) => ({
        field: item.path,
        message: item.message,
      }),
    );
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400;
    code = 'INVALID_ID';
    message = MESSAGES.VALIDATION_ERROR;
  } else if (error?.code === 11000) {
    status = 409;
    code = 'CONFLICT';
    if (error.keyPattern?.slug) {
      message = MESSAGES.SLUG_ALREADY_EXISTS;
    } else if (error.keyPattern?.['variants.sku']) {
      message = MESSAGES.SKU_ALREADY_EXISTS;
    } else {
      message = MESSAGES.EMAIL_ALREADY_EXISTS;
    }
  } else if (error?.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = MESSAGES.VALIDATION_ERROR;
  } else if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
    status = 401;
    code = 'UNAUTHORIZED';
    message = MESSAGES.TOKEN_EXPIRED;
  }

  const response = { success: false, status, error: code, message };
  if (details) response.data = details;
  if (!config.isProduction) {
    if (status === 500) response.details = [{ field: 'server', message: error.message }];
  }
  return res.status(status).json(response);
};
