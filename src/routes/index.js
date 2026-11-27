const express = require('express');
const authRoutes = require('../modules/auth/auth.routes');
const userRoutes = require('../modules/users/user.routes');

const router = express.Router();

router.use(authRoutes);
router.use(userRoutes);

module.exports = router;
