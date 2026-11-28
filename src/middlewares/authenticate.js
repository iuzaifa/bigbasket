const User = require('../modules/users/user.model');
const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');
const { verifyAccessToken } = require('../utils/token');

/**
 * Validate a bearer access token and attach the active user.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @param {import('express').NextFunction} next Express next function.
 * @returns {Promise<void>}
 * @throws {ApiError} When authentication fails.
 */
const authenticate = async (req, res, next) => {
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

/**
 * Optionally authenticate a valid bearer token while allowing anonymous requests.
 * Invalid or absent tokens continue without attaching req.user.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @param {import('express').NextFunction} next Express next function.
 * @returns {Promise<void>}
 */
const optionalAuthenticate = async (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) return next();

  try {
    const payload = verifyAccessToken(token);
    if (!payload.sub || payload.type !== 'access') return next();
    const user = await User.findById(payload.sub).select('+passwordChangedAt');
    if (!user || user.isActive === false || user.changedPasswordAfter(payload.iat || 0)) {
      return next();
    }
    req.user = user;
    return next();
  } catch (_error) {
    return next();
  }
};

module.exports = authenticate;
module.exports.optionalAuthenticate = optionalAuthenticate;
