const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

module.exports =
  (schema, source = 'body') =>
  (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const details = error.details.map(({ path, message }) => ({
        field: path.join('.'),
        message: message.replace(/"/g, ''),
      }));
      return next(new ApiError(422, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR, details));
    }

    Object.defineProperty(req, source, {
      configurable: true,
      enumerable: true,
      writable: true,
      value,
    });
    return next();
  };
