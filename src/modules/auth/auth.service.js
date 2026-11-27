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

// Build the same generic credentials error for unknown users and wrong passwords.
const invalidCredentials = () =>
  new ApiError(401, 'INVALID_CREDENTIALS', MESSAGES.INVALID_CREDENTIALS);

// Validate credentials, update login metadata, and persist the hashed refresh token.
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

// Verify and rotate a refresh token while rejecting revoked or inactive accounts.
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

// Revoke the authenticated user's refresh token in the database.
const logout = async (user) => {
  user.refreshTokenHash = undefined;
  await user.save();
};

// Save and email a one-time reset token only for an active account.
const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email });
  if (!user || !user.isActive) return;

  const token = user.createPasswordResetToken();
  await user.save();
  await emailService.sendPasswordResetEmail(user, token);
};

// Verify the reset token, update the password, and revoke prior refresh tokens.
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

// Create and email a replacement verification token for an unverified or pending email.
const resendEmailVerification = async (user) => {
  const account = await User.findById(user.id).select('+pendingEmail');
  if (!account) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
  if (account.isEmailVerified && !account.pendingEmail) {
    throw new ApiError(400, 'EMAIL_ALREADY_VERIFIED', MESSAGES.EMAIL_ALREADY_VERIFIED);
  }
  const token = account.createEmailVerificationToken();
  await account.save();
  await emailService.sendVerificationEmail(account, token, account.pendingEmail || account.email);
};

// Verify the one-time token and activate a pending email change when one exists.
const verifyEmail = async (token) => {
  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires +pendingEmail');

  if (!user) {
    throw new ApiError(
      400,
      'INVALID_VERIFICATION_TOKEN',
      MESSAGES.INVALID_OR_EXPIRED_VERIFICATION_TOKEN,
    );
  }

  if (user.pendingEmail) {
    const existingUser = await User.exists({
      email: user.pendingEmail,
      _id: { $ne: user._id },
    });
    if (existingUser) {
      throw new ApiError(409, 'EMAIL_ALREADY_EXISTS', MESSAGES.EMAIL_ALREADY_EXISTS);
    }
    user.email = user.pendingEmail;
    user.pendingEmail = undefined;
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
