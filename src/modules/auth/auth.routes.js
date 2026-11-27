const express = require('express');
const { ENDPOINTS } = require('../../constants');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');
const limiter = require('../../middlewares/rateLimiter');
const controller = require('./auth.controller');
const validation = require('./auth.validation');

const router = express.Router();

// POST http://localhost:5000/api/v1/auth/sessions
// Purpose: Authenticate credentials and issue access/refresh tokens.
// Access: Public. Middleware: Login rate limit + body validation.
// Body: { "email": "user@example.com", "password": "Secret123" }
// Success (200): { "success": true, "message": "...", "data": { "user": {}, "accessToken": "...", "refreshToken": "..." } }
router.post(
  ENDPOINTS.AUTH.SESSIONS,
  limiter.login,
  validate(validation.login),
  asyncHandler(controller.login),
);

// DELETE http://localhost:5000/api/v1/auth/sessions/current
// Purpose: Revoke the signed-in user's refresh token and log out.
// Access: Authenticated. Middleware: Bearer authentication.
// Request: Authorization: Bearer <accessToken>; no body.
// Success: 204 No Content.
router.delete(ENDPOINTS.AUTH.CURRENT_SESSION, authenticate, asyncHandler(controller.logout));

// POST http://localhost:5000/api/v1/auth/tokens
// Purpose: Rotate an existing refresh token and issue a new token pair.
// Access: Public with a valid refresh token. Middleware: Body validation.
// Body: { "refreshToken": "<refreshToken>" }
// Success (200): { "success": true, "message": "...", "data": { "user": {}, "accessToken": "...", "refreshToken": "..." } }
router.post(ENDPOINTS.AUTH.TOKENS, validate(validation.refresh), asyncHandler(controller.refresh));

// POST http://localhost:5000/api/v1/auth/password-resets
// Purpose: Send a password-reset link when the email belongs to an active account.
// Access: Public. Middleware: Password-reset rate limit + body validation.
// Body: { "email": "user@example.com" }
// Success (202): { "success": true, "message": "...", "data": {} }
router.post(
  ENDPOINTS.AUTH.PASSWORD_RESETS,
  limiter.passwordReset,
  validate(validation.requestPasswordReset),
  asyncHandler(controller.requestPasswordReset),
);

// PUT http://localhost:5000/api/v1/auth/password-resets/:token
// Purpose: Set a new password using a valid, unexpired reset token.
// Access: Public with a reset token. Middleware: Body + URL parameter validation.
// Params: token is the 64-character hexadecimal token from the reset link.
// Body: { "newPassword": "NewSecret123", "confirmNewPassword": "NewSecret123" }
// Success (200): { "success": true, "message": "...", "data": {} }
router.put(
  ENDPOINTS.AUTH.PASSWORD_RESET_BY_TOKEN,
  validate(validation.resetPassword, 'body'),
  validate(validation.resetPasswordParams, 'params'),
  asyncHandler(controller.resetPassword),
);

// POST http://localhost:5000/api/v1/auth/email-verifications
// Purpose: Send a new email-verification link to the signed-in user.
// Access: Authenticated. Middleware: Bearer authentication + verification rate limit.
// Request: Authorization: Bearer <accessToken>; no body.
// Success (202): { "success": true, "message": "...", "data": {} }
router.post(
  ENDPOINTS.AUTH.EMAIL_VERIFICATIONS,
  authenticate,
  limiter.emailVerification,
  asyncHandler(controller.resendEmailVerification),
);

// PUT http://localhost:5000/api/v1/auth/email-verifications/:token
// Purpose: Verify the email address with a valid, unexpired verification token.
// Access: Public with a verification token. Middleware: URL parameter validation.
// Params: token is the 64-character hexadecimal token from the verification link.
// Success (200): { "success": true, "message": "...", "data": {} }
router.put(
  ENDPOINTS.AUTH.EMAIL_VERIFICATION_BY_TOKEN,
  validate(validation.verifyEmailParams, 'params'),
  asyncHandler(controller.verifyEmail),
);

module.exports = router;
