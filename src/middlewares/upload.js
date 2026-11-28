const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants');

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.memoryStorage();

/**
 * Validate uploaded image mime type and original file extension.
 * @param {import('express').Request} _req Express request.
 * @param {Express.Multer.File} file Multer uploaded file.
 * @param {function(Error|null, boolean?): void} callback Multer callback.
 * @returns {void}
 */
const imageFileFilter = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
    return callback(new ApiError(400, 'INVALID_IMAGE_TYPE', MESSAGES.INVALID_IMAGE_TYPE));
  }
  return callback(null, true);
};

const productUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: imageFileFilter,
}).array('images', 5);

/**
 * Run product image upload and convert Multer failures to ApiError responses.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @param {import('express').NextFunction} next Express next function.
 * @returns {void}
 */
const uploadProductImages = (req, res, next) =>
  productUpload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof ApiError) return next(error);
    if (error.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, 'IMAGE_FILE_TOO_LARGE', MESSAGES.IMAGE_FILE_TOO_LARGE));
    }
    if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(new ApiError(400, 'IMAGE_UPLOAD_LIMIT', MESSAGES.IMAGE_UPLOAD_LIMIT));
    }
    return next(new ApiError(400, 'INVALID_IMAGE_FILE', MESSAGES.INVALID_IMAGE_FILE));
  });

module.exports = uploadProductImages;
