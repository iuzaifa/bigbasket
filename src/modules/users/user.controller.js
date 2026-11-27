const ApiResponse = require('../../utils/ApiResponse');
const { MESSAGES } = require('../../constants');
const userService = require('./user.service');

// Register an account and return its safe public profile.
const register = async (req, res) => {
  const user = await userService.register(req.body);
  return res.status(201).json(new ApiResponse(MESSAGES.USER_REGISTERED, { user }));
};

// Start an authenticated email change and return the address awaiting verification.
const updateEmail = async (req, res) => {
  const result = await userService.updateEmail(req.user.id, req.body.email);
  return res.status(202).json(new ApiResponse(MESSAGES.EMAIL_CHANGE_VERIFICATION_SENT, result));
};

// Return the authenticated user's safe profile.
const getMe = async (req, res) =>
  res
    .status(200)
    .json(new ApiResponse(MESSAGES.PROFILE_RETRIEVED, await userService.getMe(req.user.id)));

// Apply the validated full or partial profile update and return the new profile.
const updateMe = async (req, res) =>
  res
    .status(200)
    .json(
      new ApiResponse(
        MESSAGES.PROFILE_UPDATED,
        await userService.updateProfile(req.user.id, req.body),
      ),
    );

// Change the authenticated user's password and return the replacement token pair.
const changePassword = async (req, res) => {
  const result = await userService.changePassword(req.user.id, req.body);
  return res.status(200).json(new ApiResponse(MESSAGES.PASSWORD_CHANGED, result));
};

// Record a deletion request after the user re-confirms their password.
const requestDeletion = async (req, res) => {
  await userService.requestDeletion(req.user.id, req.body.password);
  return res.status(202).json(new ApiResponse(MESSAGES.ACCOUNT_DELETION_REQUESTED, {}));
};

// Return a filtered, paginated list of safe user profiles.
const listUsers = async (req, res) => {
  const result = await userService.listUsers(req.query);
  return res.status(200).json(new ApiResponse(MESSAGES.USERS_RETRIEVED, result.data, result.meta));
};

// Return one user's safe profile by ID.
const getUser = async (req, res) =>
  res
    .status(200)
    .json(
      new ApiResponse(MESSAGES.USER_RETRIEVED, await userService.getUserById(req.params.userId)),
    );

// Change a user's active state and return the updated safe profile.
const updateStatus = async (req, res) => {
  const user = await userService.updateUserStatus(
    req.user.id,
    req.params.userId,
    req.body.isActive,
  );
  return res.status(200).json(new ApiResponse(MESSAGES.USER_STATUS_UPDATED, user));
};

// Permanently remove a user account and return no response body.
const deleteUser = async (req, res) => {
  await userService.deleteUser(req.user.id, req.params.userId);
  return res.status(204).end();
};

module.exports = {
  register,
  updateEmail,
  getMe,
  updateMe,
  changePassword,
  requestDeletion,
  listUsers,
  getUser,
  updateStatus,
  deleteUser,
};
