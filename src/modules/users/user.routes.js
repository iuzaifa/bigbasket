const express = require('express');
const { ENDPOINTS } = require('../../constants');
const { ROLE } = require('../../enums');
const asyncHandler = require('../../utils/asyncHandler');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const controller = require('./user.controller');
const validation = require('./user.validation');

const router = express.Router();

router.post(ENDPOINTS.USERS.ROOT, validate(validation.register), asyncHandler(controller.register));
router.get(
  ENDPOINTS.USERS.ROOT,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.listUsers, 'query'),
  asyncHandler(controller.listUsers),
);

router.get(ENDPOINTS.USERS.ME, authenticate, asyncHandler(controller.getMe));
router.put(
  ENDPOINTS.USERS.ME,
  authenticate,
  validate(validation.replaceProfile),
  asyncHandler(controller.updateMe),
);
router.patch(
  ENDPOINTS.USERS.ME,
  authenticate,
  validate(validation.patchProfile),
  asyncHandler(controller.updateMe),
);
router.delete(
  ENDPOINTS.USERS.ME,
  authenticate,
  validate(validation.requestDeletion),
  asyncHandler(controller.requestDeletion),
);
router.put(
  ENDPOINTS.USERS.ME_PASSWORD,
  authenticate,
  validate(validation.changePassword),
  asyncHandler(controller.changePassword),
);

router.get(
  ENDPOINTS.USERS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.userId, 'params'),
  asyncHandler(controller.getUser),
);
router.patch(
  ENDPOINTS.USERS.STATUS,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.userId, 'params'),
  validate(validation.updateStatus),
  asyncHandler(controller.updateStatus),
);
router.delete(
  ENDPOINTS.USERS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN),
  validate(validation.userId, 'params'),
  asyncHandler(controller.deleteUser),
);

module.exports = router;
