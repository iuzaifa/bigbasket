class ApiError extends Error {
  // Create an HTTP-aware error carrying a stable error code and optional details.
  constructor(status, error, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.error = error;
    this.details = details;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

module.exports = ApiError;
