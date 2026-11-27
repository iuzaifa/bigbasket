/**
 * @typedef {{ name: string, email: string, password: string, phone?: string }} RegisterInput
 * @typedef {{ name: string, phone: string, avatar: object|null }} UpdateProfileInput
 * @typedef {{ currentPassword: string, newPassword: string }} ChangePasswordInput
 * @typedef {{ page: number, limit: number, role?: string, isActive?: boolean, isEmailVerified?: boolean, q?: string, sortBy: string, sortOrder: string }} ListUsersQuery
 * @template T
 * @typedef {{ data: T[], meta: { page: number, limit: number, totalItems: number, totalPages: number } }} PaginatedResult
 * @typedef {{ id: string, name: string, email: string, phone?: string, avatar?: object, role: string, isActive: boolean, isEmailVerified: boolean, deletionRequestedAt?: Date, lastLoginAt?: Date, createdAt: Date, updatedAt: Date }} SafeUser
 */
const User = require('./user.model');
const { ROLE } = require('../../enums');
const ApiError = require('../../utils/ApiError');
const { MESSAGES } = require('../../constants');
const { createTokenPair, hashToken } = require('../../utils/token');
const { getPagination, getPaginationMeta } = require('../../utils/pagination');
const emailService = require('../../services/email.service');

// Shape a database user document into the fields safe to expose through the API.
/** @param {object} user @returns {SafeUser} */
const toSafeUser = (user) => ({
  id: user.id || user._id.toString(),
  name: user.name,
  email: user.email,
  ...(user.phone !== undefined && { phone: user.phone }),
  ...(user.avatar !== undefined && { avatar: user.avatar }),
  role: user.role,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
  ...(user.deletionRequestedAt && { deletionRequestedAt: user.deletionRequestedAt }),
  ...(user.lastLoginAt && { lastLoginAt: user.lastLoginAt }),
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// Create a standard user account, persist its email token, and send verification.
/** @param {RegisterInput} input */
const register = async (input) => {
  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password,
    phone: input.phone,
    role: ROLE.USER,
  });
  const token = user.createEmailVerificationToken();
  await user.save();
  await emailService.sendVerificationEmail(user, token);
  return toSafeUser(user);
};

// Store a proposed email privately and send a verification link to that address.
const updateEmail = async (userId, email) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
  if (user.email === email) {
    throw new ApiError(400, 'EMAIL_UNCHANGED', MESSAGES.EMAIL_UNCHANGED);
  }

  const existingUser = await User.exists({ email, _id: { $ne: user._id } });
  if (existingUser) {
    throw new ApiError(409, 'EMAIL_ALREADY_EXISTS', MESSAGES.EMAIL_ALREADY_EXISTS);
  }

  user.pendingEmail = email;
  const token = user.createEmailVerificationToken();
  await user.save();
  await emailService.sendVerificationEmail(user, token, email);
  return { pendingEmail: email };
};

// Find a user by ID and return only the safe profile fields.
const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
  return toSafeUser(user);
};

// Update only supplied editable profile fields, preserving omitted fields.
/** @param {string} userId @param {UpdateProfileInput} changes */
const updateProfile = async (userId, changes) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);

  for (const field of ['name', 'phone', 'avatar']) {
    if (Object.hasOwn(changes, field)) user[field] = changes[field];
  }
  await user.save();
  return toSafeUser(user);
};

// Verify the current password, reject password reuse, and rotate credentials.
/** @param {string} userId @param {ChangePasswordInput} input */
const changePassword = async (userId, input) => {
  const user = await User.findById(userId).select('+password');
  if (!user || !(await user.comparePassword(input.currentPassword))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', MESSAGES.PASSWORD_MISMATCH);
  }
  if (await user.comparePassword(input.newPassword)) {
    throw new ApiError(400, 'PASSWORD_REUSE', MESSAGES.PASSWORD_REUSE);
  }

  user.password = input.newPassword;
  user.refreshTokenHash = undefined;
  await user.save();
  const tokens = createTokenPair(user.id);
  user.refreshTokenHash = hashToken(tokens.refreshToken);
  await user.save();
  return { user: toSafeUser(user), ...tokens };
};

// Verify the account password, mark a deletion request, and revoke refresh access.
const requestDeletion = async (userId, password) => {
  const user = await User.findById(userId).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', MESSAGES.PASSWORD_MISMATCH);
  }
  user.deletionRequestedAt = new Date();
  user.refreshTokenHash = undefined;
  await user.save();
};

// Apply validated filters and pagination, then fetch records and total count together.
/** @param {ListUsersQuery} query @returns {Promise<PaginatedResult<SafeUser>>} */
const listUsers = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.isActive !== undefined) filter.isActive = query.isActive;
  if (query.isEmailVerified !== undefined) filter.isEmailVerified = query.isEmailVerified;
  if (query.q) {
    // Escape search input so it is treated as literal text rather than a regex pattern.
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const search = new RegExp(escaped, 'i');
    filter.$or = [{ name: search }, { email: search }];
  }

  const sort = { [query.sortBy || 'createdAt']: query.sortOrder === 'asc' ? 1 : -1 };
  const [users, totalItems] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  return {
    data: users.map(toSafeUser),
    meta: getPaginationMeta(page, limit, totalItems),
  };
};

// Retrieve a user's safe profile by ID, returning not-found for a missing account.
const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
  return toSafeUser(user);
};

// Change account activity while preventing an administrator from disabling themselves.
const updateUserStatus = async (adminId, userId, isActive) => {
  if (adminId === userId && !isActive) {
    throw new ApiError(
      400,
      'SELF_DEACTIVATION_FORBIDDEN',
      MESSAGES.CURRENT_ADMIN_DEACTIVATE_FORBIDDEN,
    );
  }

  const user = await User.findById(userId).select('+refreshTokenHash');
  if (!user) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
  user.isActive = isActive;
  if (!isActive) user.refreshTokenHash = undefined;
  await user.save();
  return toSafeUser(user);
};

// Delete another user, while protecting the acting admin and the last admin account.
const deleteUser = async (adminId, userId) => {
  if (adminId === userId) {
    throw new ApiError(400, 'SELF_DELETE_FORBIDDEN', MESSAGES.CURRENT_USER_DELETE_FORBIDDEN);
  }
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
  if (user.role === ROLE.ADMIN && (await User.countDocuments({ role: ROLE.ADMIN })) <= 1) {
    throw new ApiError(400, 'LAST_ADMIN_DELETE_FORBIDDEN', MESSAGES.LAST_ADMIN_DELETE_FORBIDDEN);
  }
  await User.deleteOne({ _id: user._id });
};

module.exports = {
  toSafeUser,
  register,
  updateEmail,
  getMe,
  updateProfile,
  changePassword,
  requestDeletion,
  listUsers,
  getUserById,
  updateUserStatus,
  deleteUser,
};
