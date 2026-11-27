/**
 * @typedef {{ email: string, password: string }} LoginInput
 * @typedef {{ accessToken: string, refreshToken: string }} AuthTokens
 */
const jwt = require('jsonwebtoken');
const User = require('../users/user.model');
const userService = require('../users/user.service');
const ApiError = require('../../utils/ApiError');
const { MESSAGES } = require('../../constants');
const { hashToken, createTokenPair, verifyRefreshToken } = require('../../utils/token');
const emailService = require('../../services/email.service');

const invalidCredentials = () =>
  new ApiError(401, 'INVALID_CREDENTIALS', MESSAGES.INVALID_CREDENTIALS);

/** @param {LoginInput} input */
const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw invalidCredentials();
  if (!user.isActive) throw new ApiError(403, 'FORBIDDEN', MESSAGES.FORBIDDEN);

  const tokens = createTokenPair(user.id);
  user.refreshTokenHash = hashToken(tokens.refreshToken);
  user.lastLoginAt = new Date();
  await user.save();

  return { user: userService.toSafeUser(user), ...tokens };
};

const refresh = async (refreshToken) => {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', MESSAGES.INVALID_REFRESH_TOKEN);
    }
    throw error;
  }
  if (payload.type !== 'refresh' || !payload.sub) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', MESSAGES.INVALID_REFRESH_TOKEN);
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    if (user) {
      user.refreshTokenHash = undefined;
      await user.save();
    }
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', MESSAGES.INVALID_REFRESH_TOKEN);
  }
  if (!user.isActive)
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', MESSAGES.INVALID_REFRESH_TOKEN);

  const tokens = createTokenPair(user.id);
  user.refreshTokenHash = hashToken(tokens.refreshToken);
  await user.save();
  return { user: userService.toSafeUser(user), ...tokens };
};

const logout = async (user) => {
  user.refreshTokenHash = undefined;
  await user.save();
};

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email });
  if (!user || !user.isActive) return;

  const token = user.createPasswordResetToken();
  await user.save();
  await emailService.sendPasswordResetEmail(user, token);
};

const resetPassword = async (token, newPassword) => {
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires +refreshTokenHash');

  if (!user) {
    throw new ApiError(400, 'INVALID_RESET_TOKEN', MESSAGES.INVALID_OR_EXPIRED_RESET_TOKEN);
  }

  user.password = newPassword;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHash = undefined;
  await user.save();
};

const resendEmailVerification = async (user) => {
  if (user.isEmailVerified) {
    throw new ApiError(400, 'EMAIL_ALREADY_VERIFIED', MESSAGES.EMAIL_ALREADY_VERIFIED);
  }
  const token = user.createEmailVerificationToken();
  await user.save();
  await emailService.sendVerificationEmail(user, token);
};

const verifyEmail = async (token) => {
  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    throw new ApiError(
      400,
      'INVALID_VERIFICATION_TOKEN',
      MESSAGES.INVALID_OR_EXPIRED_VERIFICATION_TOKEN,
    );
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();
};

module.exports = {
  login,
  refresh,
  logout,
  requestPasswordReset,
  resetPassword,
  resendEmailVerification,
  verifyEmail,
};
