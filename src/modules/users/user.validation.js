const Joi = require('joi');
const { ROLE } = require('../../enums');
const { MESSAGES } = require('../../constants');

const password = Joi.string()
  .min(8)
  .pattern(/[A-Za-z]/)
  .pattern(/[0-9]/)
  .messages({
    'string.pattern.base': MESSAGES.PASSWORD_POLICY,
  });

const avatar = Joi.alternatives()
  .try(
    Joi.object({
      url: Joi.string().uri().allow(''),
      publicId: Joi.string().allow(''),
    }).unknown(false),
    Joi.valid(null),
  )
  .required();

const profileFields = {
  name: Joi.string().trim().min(2).max(80),
  phone: Joi.string().trim().max(30).allow(''),
  avatar,
};

module.exports = {
  register: Joi.object({
    name: profileFields.name.required(),
    email: Joi.string().email().lowercase().trim().required(),
    password: password.required(),
    phone: profileFields.phone.optional(),
  }),
  updateEmail: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
  }),
  replaceProfile: Joi.object({
    name: profileFields.name.required(),
    phone: profileFields.phone.required(),
    avatar,
  }),
  patchProfile: Joi.object({ ...profileFields, avatar: avatar.optional() }).min(1),
  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: password.required(),
    confirmNewPassword: Joi.any().valid(Joi.ref('newPassword')).required(),
  }),
  requestDeletion: Joi.object({
    password: Joi.string().required(),
  }),
  listUsers: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    role: Joi.string().valid(...Object.values(ROLE)),
    isActive: Joi.boolean(),
    isEmailVerified: Joi.boolean(),
    q: Joi.string().trim().max(100).allow(''),
    sortBy: Joi.string()
      .valid('name', 'email', 'role', 'isActive', 'isEmailVerified', 'createdAt', 'lastLoginAt')
      .default('createdAt'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),
  userId: Joi.object({
    userId: Joi.string().hex().length(24).required(),
  }),
  updateStatus: Joi.object({
    isActive: Joi.boolean().required(),
  }),
};
