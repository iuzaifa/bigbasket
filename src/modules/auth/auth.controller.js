/**
 * @typedef {{ accessToken: string, refreshToken: string }} AuthTokens
 */
const ApiResponse = require('../../utils/ApiResponse');
const { MESSAGES } = require('../../constants');
const authService = require('./auth.service');

// Authenticate the submitted credentials and return the user with a token pair.
const login = async (req, res) => {
  const result = await authService.login(req.body);
  return res.status(200).json(new ApiResponse(MESSAGES.LOGIN_SUCCESS, result));
};

// Revoke the authenticated user's refresh token and return an empty response.
const logout = async (req, res) => {
  await authService.logout(req.user);
  return res.status(204).end();
};

// Exchange a refresh token for a rotated access and refresh token pair.
const refresh = async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken);
  return res.status(200).json(new ApiResponse(MESSAGES.TOKEN_REFRESHED, result));
};

// Start password recovery without revealing whether the email has an account.
const requestPasswordReset = async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  return res.status(202).json(new ApiResponse(MESSAGES.PASSWORD_RESET_REQUESTED, {}));
};

// Apply a new password after the service validates the reset token.
const resetPassword = async (req, res) => {
  await authService.resetPassword(req.params.token, req.body.newPassword);
  return res.status(200).json(new ApiResponse(MESSAGES.PASSWORD_RESET_SUCCESS, {}));
};

// Send a replacement email-verification message to the authenticated user.
const resendEmailVerification = async (req, res) => {
  await authService.resendEmailVerification(req.user);
  return res.status(202).json(new ApiResponse(MESSAGES.EMAIL_VERIFICATION_SENT, {}));
};

// Mark the account's email address verified using the URL token.
const verifyEmail = async (req, res) => {
  await authService.verifyEmail(req.params.token);
  return res.status(200).json(new ApiResponse(MESSAGES.EMAIL_VERIFIED, {}));
};

module.exports = {
  login,
  logout,
  refresh,
  requestPasswordReset,
  resetPassword,
  resendEmailVerification,
  verifyEmail,
};
