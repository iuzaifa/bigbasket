const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (userId) =>
  jwt.sign({ sub: userId, type: 'access' }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });

const signRefreshToken = (userId) =>
  jwt.sign({ sub: userId, type: 'refresh' }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });

const createTokenPair = (userId) => ({
  accessToken: signAccessToken(userId),
  refreshToken: signRefreshToken(userId),
});

module.exports = {
  hashToken,
  signAccessToken,
  signRefreshToken,
  createTokenPair,
  verifyAccessToken: (token) => jwt.verify(token, config.jwt.accessSecret),
  verifyRefreshToken: (token) => jwt.verify(token, config.jwt.refreshSecret),
};
