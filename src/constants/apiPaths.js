const API_PREFIX = '/api/v1';

const BASE_PATHS = Object.freeze({
  AUTH: '/auth',
  USERS: '/users',
  PRODUCTS: '/products',
  CATEGORIES: '/categories',
  BRANDS: '/brands',
  CART: '/cart',
  WISHLIST: '/wishlist',
  ORDERS: '/orders',
  PAYMENTS: '/payments',
  INVENTORY: '/inventory',
  REVIEWS: '/reviews',
  COUPONS: '/coupons',
  SHIPPING: '/shipping',
  RETURNS: '/returns',
  REFUNDS: '/refunds',
  SEARCH: '/search',
  NOTIFICATIONS: '/notifications',
  SELLERS: '/sellers',
  ADMIN: '/admin',
  WEBHOOKS: '/webhooks',
});

const ENDPOINTS = Object.freeze({
  HEALTH: '/health',
  AUTH: Object.freeze({
    LOGIN: '/login',
    LOGOUT: '/logout',
    REFRESH_TOKEN: '/refreshtoken',
    REQUEST_PASSWORD_RESET: '/forgotpassword',
    RESET_PASSWORD: '/resetpassword/:token',
    RESEND_EMAIL_VERIFICATION: '/resendverification',
    VERIFY_EMAIL: '/verifyemail',
  }),
  USERS: Object.freeze({
    REGISTER: '/register',
    LIST: '/users',
    ME: '/me',
    UPDATE_EMAIL: '/updateemail',
    CHANGE_PASSWORD: '/changepassword',
    BY_ID: '/users/:userId',
    STATUS: '/users/:userId/status',
  }),
  PRODUCTS: Object.freeze({
    ROOT: '/',
    BY_ID: '/:productId',
    STATUS: '/:productId/status',
    IMAGES: '/:productId/images',
    IMAGE_BY_ID: '/:productId/images/:imageId',
    VARIANTS: '/:productId/variants',
    VARIANT_BY_ID: '/:productId/variants/:variantId',
  }),
});

module.exports = { API_PREFIX, BASE_PATHS, ENDPOINTS, PATHS: BASE_PATHS };
