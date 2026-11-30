/**
 * Wraps an async Express route/controller handler and forwards any thrown error
 * to the global Express error middleware.
 * @param {Function} fn Async request handler (req, res, next)
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
