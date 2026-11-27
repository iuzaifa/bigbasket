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
    SESSIONS: '/sessions',
    CURRENT_SESSION: '/sessions/current',
    TOKENS: '/tokens',
    PASSWORD_RESETS: '/password-resets',
    PASSWORD_RESET_BY_TOKEN: '/password-resets/:token',
    EMAIL_VERIFICATIONS: '/email-verifications',
    EMAIL_VERIFICATION_BY_TOKEN: '/email-verifications/:token',
  }),
  USERS: Object.freeze({
    ROOT: '/',
    ME: '/me',
    ME_PASSWORD: '/me/password',
    BY_ID: '/:userId',
    STATUS: '/:userId/status',
  }),
});

module.exports = { API_PREFIX, BASE_PATHS, ENDPOINTS, PATHS: BASE_PATHS };
