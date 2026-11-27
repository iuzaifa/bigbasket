const express = require('express');
const { BASE_PATHS } = require('../constants');
const authRoutes = require('../modules/auth/auth.routes');
const userRoutes = require('../modules/users/user.routes');

const router = express.Router();

router.use(BASE_PATHS.AUTH, authRoutes);
router.use(BASE_PATHS.USERS, userRoutes);

module.exports = router;
