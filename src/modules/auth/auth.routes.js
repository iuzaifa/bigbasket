const express = require('express');
const { ENDPOINTS } = require('../../constants');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');
const limiter = require('../../middlewares/rateLimiter');
const controller = require('./auth.controller');
const validation = require('./auth.validation');

const router = express.Router();

// POST http://localhost:5000/api/v1/login
// Purpose: Authenticate credentials and issue access/refresh tokens.
// Access: Public. Middleware: Login rate limit + body validation.
// Body: { "email": "user@example.com", "password": "Secret123" }
// Success (200): { "success": true, "message": "...", "data": { "user": {}, "accessToken": "...", "refreshToken": "..." } }
router.post(
  ENDPOINTS.AUTH.LOGIN,
  limiter.login,
  validate(validation.login),
  asyncHandler(controller.login),
);

// DELETE http://localhost:5000/api/v1/logout
// Purpose: Revoke the signed-in user's refresh token and log out.
// Access: Authenticated. Middleware: Bearer authentication.
// Request: Authorization: Bearer <accessToken>; no body.
// Success: 204 No Content.
router.delete(ENDPOINTS.AUTH.LOGOUT, authenticate, asyncHandler(controller.logout));

// POST http://localhost:5000/api/v1/refreshtoken
// Purpose: Rotate an existing refresh token and issue a new token pair.
// Access: Public with a valid refresh token. Middleware: Body validation.
// Body: { "refreshToken": "<refreshToken>" }
// Success (200): { "success": true, "message": "...", "data": { "user": {}, "accessToken": "...", "refreshToken": "..." } }
router.post(
  ENDPOINTS.AUTH.REFRESH_TOKEN,
  validate(validation.refresh),
  asyncHandler(controller.refresh),
);

// POST http://localhost:5000/api/v1/forgotpassword
// Purpose: Send a password-reset link without revealing whether the email has an account.
// Access: Public. Middleware: Password-reset rate limit + body validation.
// Body: { "email": "user@example.com" }
// Success (202): { "success": true, "message": "...", "data": {} }
router.post(
  ENDPOINTS.AUTH.REQUEST_PASSWORD_RESET,
  limiter.passwordReset,
  validate(validation.requestPasswordReset),
  asyncHandler(controller.requestPasswordReset),
);

// PUT http://localhost:5000/api/v1/resetpassword/:token
// Purpose: Set a new password using a valid, unexpired reset token.
// Access: Public with a reset token. Middleware: Body + URL parameter validation.
// Params: token is the 64-character hexadecimal token from the reset link.
// Body: { "newPassword": "NewSecret123", "confirmNewPassword": "NewSecret123" }
// Success (200): { "success": true, "message": "...", "data": {} }
router.put(
  ENDPOINTS.AUTH.RESET_PASSWORD,
  validate(validation.resetPassword, 'body'),
  validate(validation.resetPasswordParams, 'params'),
  asyncHandler(controller.resetPassword),
);

// POST http://localhost:5000/api/v1/resendverification
// Purpose: Send another verification link to the current or pending email address.
// Access: Authenticated. Middleware: Bearer authentication + verification rate limit.
// Request: Authorization: Bearer <accessToken>; no body.
// Success (202): { "success": true, "message": "...", "data": {} }
router.post(
  ENDPOINTS.AUTH.RESEND_EMAIL_VERIFICATION,
  authenticate,
  limiter.emailVerification,
  asyncHandler(controller.resendEmailVerification),
);

// POST http://localhost:5000/api/v1/verifyemail
// Purpose: Verify registration email or complete a pending email change.
// Access: Public with a verification token. Middleware: Body validation.
// Body: { "token": "<64-character token from the email link>" }
// Success (200): { "success": true, "message": "...", "data": {} }
router.post(
  ENDPOINTS.AUTH.VERIFY_EMAIL,
  validate(validation.verifyEmail),
  asyncHandler(controller.verifyEmail),
);

module.exports = router;
