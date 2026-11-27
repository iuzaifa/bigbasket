const User = require('../modules/users/user.model');
const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');
const { verifyAccessToken } = require('../utils/token');

// Validate the bearer access token, reload its active user, and attach that user to the request.
module.exports = async (req, res, next) => {
  let payload;
  try {
    const authorization = req.get('authorization') || '';
    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new ApiError(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
    }

    payload = verifyAccessToken(token);
    if (!payload.sub || payload.type !== 'access') {
      throw new ApiError(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
    }
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    return next(new ApiError(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED));
  }

  try {
    const user = await User.findById(payload.sub).select('+passwordChangedAt');
    if (!user || user.isActive === false || user.changedPasswordAfter(payload.iat || 0)) {
      throw new ApiError(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};
