const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');

// Hash a one-time token before storing it in the database.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Sign a short-lived access token for a user.
const signAccessToken = (userId) =>
  jwt.sign({ sub: userId, type: 'access' }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });

// Sign a longer-lived refresh token for a user.
const signRefreshToken = (userId) =>
  jwt.sign({ sub: userId, type: 'refresh' }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });

// Issue a new access and refresh token pair for the same user.
const createTokenPair = (userId) => ({
  accessToken: signAccessToken(userId),
  refreshToken: signRefreshToken(userId),
});

module.exports = {
  hashToken,
  signAccessToken,
  signRefreshToken,
  createTokenPair,
  // Verify a signed access token and return its decoded claims.
  verifyAccessToken: (token) => jwt.verify(token, config.jwt.accessSecret),
  // Verify a signed refresh token and return its decoded claims.
  verifyRefreshToken: (token) => jwt.verify(token, config.jwt.refreshSecret),
};
