const express = require('express');
const { ENDPOINTS } = require('../../constants');
const { ROLE } = require('../../enums');
const asyncHandler = require('../../utils/asyncHandler');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const limiter = require('../../middlewares/rateLimiter');
const validate = require('../../middlewares/validate');
const controller = require('./user.controller');
const validation = require('./user.validation');

const router = express.Router();

// POST http://localhost:5000/api/v1/register
// Purpose: Register a user account and send an email-verification link.
// Access: Public. Middleware: Registration body validation.
// Body: { "name": "Jane Doe", "email": "jane@example.com", "password": "Secret123", "phone": "+15551234567" }
// Success (201): { "success": true, "message": "...", "data": { "user": { "id": "...", "name": "...", "email": "...", "role": "user" } } }
router.post(
  ENDPOINTS.USERS.REGISTER,
  validate(validation.register),
  asyncHandler(controller.register),
);

// PUT http://localhost:5000/api/v1/updateemail
// Purpose: Request an email change and send a verification link to the new address.
// Access: Authenticated. Middleware: Bearer authentication + verification rate limit + body validation.
// Body: { "email": "new-address@example.com" }
// Success (202): { "success": true, "message": "...", "data": { "pendingEmail": "new-address@example.com" } }
router.put(
  ENDPOINTS.USERS.UPDATE_EMAIL,
  authenticate,
  limiter.emailVerification,
  validate(validation.updateEmail),
  asyncHandler(controller.updateEmail),
);

// GET http://localhost:5000/api/v1/users
// Purpose: List users with pagination, optional filters, and text search.
// Access: Admin only. Middleware: Bearer authentication + admin authorization + query validation.
// Query: page, limit, role, isActive, isEmailVerified, q, sortBy, sortOrder.
// Success (200): { "success": true, "message": "...", "data": [{ "id": "...", "name": "...", "email": "..." }], "meta": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }
router.get(
  ENDPOINTS.USERS.LIST,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.listUsers, 'query'),
  asyncHandler(controller.listUsers),
);

// GET http://localhost:5000/api/v1/me
// Purpose: Retrieve the signed-in user's safe profile.
// Access: Authenticated. Middleware: Bearer authentication.
// Request: Authorization: Bearer <accessToken>; no body.
// Success (200): { "success": true, "message": "...", "data": { "id": "...", "name": "...", "email": "...", "role": "user" } }
router.get(ENDPOINTS.USERS.ME, authenticate, asyncHandler(controller.getMe));

// PUT http://localhost:5000/api/v1/me
// Purpose: Replace the editable fields in the signed-in user's profile.
// Access: Authenticated. Middleware: Bearer authentication + body validation.
// Body: { "name": "Jane Doe", "phone": "+15551234567", "avatar": { "url": "https://example.com/avatar.png", "publicId": "avatar-id" } }
// Success (200): { "success": true, "message": "...", "data": { "id": "...", "name": "...", "email": "...", "phone": "...", "avatar": {} } }
router.put(
  ENDPOINTS.USERS.ME,
  authenticate,
  validate(validation.replaceProfile),
  asyncHandler(controller.updateMe),
);

// PATCH http://localhost:5000/api/v1/me
// Purpose: Update one or more editable fields in the signed-in user's profile.
// Access: Authenticated. Middleware: Bearer authentication + body validation.
// Body: Any non-empty subset of { "name": "Jane Doe", "phone": "+15551234567", "avatar": null }.
// Success (200): { "success": true, "message": "...", "data": { "id": "...", "name": "...", "email": "..." } }
router.patch(
  ENDPOINTS.USERS.ME,
  authenticate,
  validate(validation.patchProfile),
  asyncHandler(controller.updateMe),
);

// DELETE http://localhost:5000/api/v1/me
// Purpose: Request account deletion and invalidate the current refresh token.
// Access: Authenticated. Middleware: Bearer authentication + body validation.
// Body: { "password": "Secret123" }
// Success (202): { "success": true, "message": "...", "data": {} }
router.delete(
  ENDPOINTS.USERS.ME,
  authenticate,
  validate(validation.requestDeletion),
  asyncHandler(controller.requestDeletion),
);

// PUT http://localhost:5000/api/v1/changepassword
// Purpose: Change the signed-in user's password and issue a fresh token pair.
// Access: Authenticated. Middleware: Bearer authentication + body validation.
// Body: { "currentPassword": "Secret123", "newPassword": "NewSecret123", "confirmNewPassword": "NewSecret123" }
// Success (200): { "success": true, "message": "...", "data": { "user": {}, "accessToken": "...", "refreshToken": "..." } }
router.put(
  ENDPOINTS.USERS.CHANGE_PASSWORD,
  authenticate,
  validate(validation.changePassword),
  asyncHandler(controller.changePassword),
);

// GET http://localhost:5000/api/v1/users/:userId
// Purpose: Retrieve a user's safe profile by ID.
// Access: Admin only. Middleware: Bearer authentication + admin authorization + URL parameter validation.
// Params: userId is a 24-character MongoDB ObjectId.
// Success (200): { "success": true, "message": "...", "data": { "id": "...", "name": "...", "email": "..." } }
router.get(
  ENDPOINTS.USERS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.userId, 'params'),
  asyncHandler(controller.getUser),
);

// PATCH http://localhost:5000/api/v1/users/:userId/status
// Purpose: Activate or deactivate a user account.
// Access: Admin only. Middleware: Bearer authentication + admin authorization + URL parameter + body validation.
// Params: userId is a 24-character MongoDB ObjectId. Body: { "isActive": false }
// Success (200): { "success": true, "message": "...", "data": { "id": "...", "isActive": false } }
router.patch(
  ENDPOINTS.USERS.STATUS,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.userId, 'params'),
  validate(validation.updateStatus),
  asyncHandler(controller.updateStatus),
);

// DELETE http://localhost:5000/api/v1/users/:userId
// Purpose: Permanently delete a user account.
// Access: Admin only. Middleware: Bearer authentication + admin authorization + URL parameter validation.
// Params: userId is a 24-character MongoDB ObjectId; no body.
// Success: 204 No Content.
router.delete(
  ENDPOINTS.USERS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.userId, 'params'),
  asyncHandler(controller.deleteUser),
);

module.exports = router;
