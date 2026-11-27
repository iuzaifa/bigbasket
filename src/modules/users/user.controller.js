const ApiResponse = require('../../utils/ApiResponse');
const { MESSAGES } = require('../../constants');
const userService = require('./user.service');

const register = async (req, res) => {
  const user = await userService.register(req.body);
  return res.status(201).json(new ApiResponse(MESSAGES.USER_REGISTERED, { user }));
};

const getMe = async (req, res) =>
  res
    .status(200)
    .json(new ApiResponse(MESSAGES.PROFILE_RETRIEVED, await userService.getMe(req.user.id)));

const updateMe = async (req, res) =>
  res
    .status(200)
    .json(
      new ApiResponse(
        MESSAGES.PROFILE_UPDATED,
        await userService.updateProfile(req.user.id, req.body),
      ),
    );

const changePassword = async (req, res) => {
  const result = await userService.changePassword(req.user.id, req.body);
  return res.status(200).json(new ApiResponse(MESSAGES.PASSWORD_CHANGED, result));
};

const requestDeletion = async (req, res) => {
  await userService.requestDeletion(req.user.id, req.body.password);
  return res.status(202).json(new ApiResponse(MESSAGES.ACCOUNT_DELETION_REQUESTED, {}));
};

const listUsers = async (req, res) => {
  const result = await userService.listUsers(req.query);
  return res.status(200).json(new ApiResponse(MESSAGES.USERS_RETRIEVED, result.data, result.meta));
};

const getUser = async (req, res) =>
  res
    .status(200)
    .json(
      new ApiResponse(MESSAGES.USER_RETRIEVED, await userService.getUserById(req.params.userId)),
    );

const updateStatus = async (req, res) => {
  const user = await userService.updateUserStatus(
    req.user.id,
    req.params.userId,
    req.body.isActive,
  );
  return res.status(200).json(new ApiResponse(MESSAGES.USER_STATUS_UPDATED, user));
};

const deleteUser = async (req, res) => {
  await userService.deleteUser(req.user.id, req.params.userId);
  return res.status(204).end();
};

module.exports = {
  register,
  getMe,
  updateMe,
  changePassword,
  requestDeletion,
  listUsers,
  getUser,
  updateStatus,
  deleteUser,
};
