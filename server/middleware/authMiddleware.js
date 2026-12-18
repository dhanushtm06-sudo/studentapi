const { verifyAccessToken } = require('../services/tokenService');
const { AppError } = require('./errorMiddleware');

function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Provide a Bearer access token.', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token is missing.', 401));
  }

  try {
    const decoded = verifyAccessToken(token);
    if (!decoded.sub) {
      return next(new AppError('Invalid authentication token.', 401));
    }
    req.user = {
      id: String(decoded.sub),
      email: decoded.email,
      role: decoded.role || 'user',
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Access token has expired.', 401));
    }
    return next(new AppError('Invalid or malformed access token.', 401));
  }
}

module.exports = {
  authenticate,
};
