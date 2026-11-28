const express = require('express');
const { BASE_PATHS } = require('../constants');
const authRoutes = require('../modules/auth/auth.routes');
const userRoutes = require('../modules/users/user.routes');
const productRoutes = require('../modules/products/product.routes');

const router = express.Router();

router.use(authRoutes);
router.use(userRoutes);
router.use(BASE_PATHS.PRODUCTS, productRoutes);

module.exports = router;
