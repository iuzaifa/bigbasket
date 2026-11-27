// Wrap an async route handler so rejected promises are forwarded to Express error handling.
module.exports = (handler) => {
  // Convert synchronous throws and promise rejections into next(error).
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
};
