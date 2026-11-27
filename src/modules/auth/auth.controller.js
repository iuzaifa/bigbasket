/**
 * @typedef {{ accessToken: string, refreshToken: string }} AuthTokens
 */
const ApiResponse = require('../../utils/ApiResponse');
const { MESSAGES } = require('../../constants');
const authService = require('./auth.service');

const login = async (req, res) => {
  const result = await authService.login(req.body);
  return res.status(200).json(new ApiResponse(MESSAGES.LOGIN_SUCCESS, result));
};

const logout = async (req, res) => {
  await authService.logout(req.user);
  return res.status(204).end();
};

const refresh = async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken);
  return res.status(200).json(new ApiResponse(MESSAGES.TOKEN_REFRESHED, result));
};

const requestPasswordReset = async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  return res.status(202).json(new ApiResponse(MESSAGES.PASSWORD_RESET_REQUESTED, {}));
};

const resetPassword = async (req, res) => {
  await authService.resetPassword(req.params.token, req.body.newPassword);
  return res.status(200).json(new ApiResponse(MESSAGES.PASSWORD_RESET_SUCCESS, {}));
};

const resendEmailVerification = async (req, res) => {
  await authService.resendEmailVerification(req.user);
  return res.status(202).json(new ApiResponse(MESSAGES.EMAIL_VERIFICATION_SENT, {}));
};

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
