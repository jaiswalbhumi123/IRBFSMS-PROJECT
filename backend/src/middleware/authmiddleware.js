const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Verifies Bearer JWT token from Authorization header or query parameter (?token= for SSE).
 */
exports.protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  try {
    req.user = jwt.verify(token, env.jwtSecret);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

/**
 * Restricts route access strictly to Admin role.
 */
exports.adminOnly = (req, res, next) => {
  if (!req.user || req.user.role?.toLowerCase() !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }
  next();
};
