const Joi = require('joi');
const { MESSAGES } = require('../../constants');

const password = Joi.string()
  .min(8)
  .pattern(/[A-Za-z]/)
  .pattern(/[0-9]/)
  .messages({
    'string.pattern.base': MESSAGES.PASSWORD_POLICY,
  });

module.exports = {
  login: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
    password: Joi.string().required(),
  }),
  refresh: Joi.object({
    refreshToken: Joi.string().required(),
  }),
  requestPasswordReset: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
  }),
  resetPassword: Joi.object({
    newPassword: password.required(),
    confirmNewPassword: Joi.any().valid(Joi.ref('newPassword')).required(),
  }),
  resetPasswordParams: Joi.object({
    token: Joi.string().hex().length(64).required(),
  }),
  verifyEmailParams: Joi.object({
    token: Joi.string().hex().length(64).required(),
  }),
};
