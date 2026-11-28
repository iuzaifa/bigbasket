const Joi = require('joi');

/**
 * Create a Joi ObjectId validator for params and body fields.
 * @returns {Joi.StringSchema} Joi string schema for MongoDB ObjectIds.
 */
const objectId = () =>
  Joi.string().trim().hex().length(24).messages({
    'string.hex': 'must be a valid ObjectId',
    'string.length': 'must be a valid ObjectId',
  });

module.exports = objectId;
