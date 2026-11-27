const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

// Build middleware that validates and normalizes a request body, query, or parameter object.
module.exports =
  (schema, source = 'body') =>
  // Replace validated request data with Joi's converted and unknown-field-stripped value.
  (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const details = error.details.map(
        // Convert Joi's path and message into the API's validation detail shape.
        ({ path, message }) => ({
          field: path.join('.'),
          message: message.replace(/"/g, ''),
        }),
      );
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
