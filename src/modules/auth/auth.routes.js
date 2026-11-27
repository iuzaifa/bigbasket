const express = require('express');
const { ENDPOINTS } = require('../../constants');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');
const limiter = require('../../middlewares/rateLimiter');
const controller = require('./auth.controller');
const validation = require('./auth.validation');

const router = express.Router();

router.post(
  ENDPOINTS.AUTH.SESSIONS,
  limiter.login,
  validate(validation.login),
  asyncHandler(controller.login),
);
router.delete(ENDPOINTS.AUTH.CURRENT_SESSION, authenticate, asyncHandler(controller.logout));
router.post(ENDPOINTS.AUTH.TOKENS, validate(validation.refresh), asyncHandler(controller.refresh));
router.post(
  ENDPOINTS.AUTH.PASSWORD_RESETS,
  limiter.passwordReset,
  validate(validation.requestPasswordReset),
  asyncHandler(controller.requestPasswordReset),
);
router.put(
  ENDPOINTS.AUTH.PASSWORD_RESET_BY_TOKEN,
  validate(validation.resetPassword, 'body'),
  validate(validation.resetPasswordParams, 'params'),
  asyncHandler(controller.resetPassword),
);
router.post(
  ENDPOINTS.AUTH.EMAIL_VERIFICATIONS,
  authenticate,
  limiter.emailVerification,
  asyncHandler(controller.resendEmailVerification),
);
router.put(
  ENDPOINTS.AUTH.EMAIL_VERIFICATION_BY_TOKEN,
  validate(validation.verifyEmailParams, 'params'),
  asyncHandler(controller.verifyEmail),
);

module.exports = router;
