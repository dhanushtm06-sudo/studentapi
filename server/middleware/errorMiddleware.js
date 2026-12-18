class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

function extractDuplicateField(err) {
  if (err.keyPattern && typeof err.keyPattern === 'object') {
    const keys = Object.keys(err.keyPattern);
    if (keys.length > 0) return keys[0];
  }
  if (err.keyValue && typeof err.keyValue === 'object') {
    const keys = Object.keys(err.keyValue);
    if (keys.length > 0) return keys[0];
  }
  return 'field';
}

function errorHandler(err, req, res, _next) {
  // Log error safely without exposing request bodies containing passwords/tokens
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'resource'} identifier`,
    });
  }

  if (err.code === 11000) {
    const field = extractDuplicateField(err);
    const labelMap = {
      rollNumber: 'Roll number',
      email: 'Email address',
    };
    const label = labelMap[field] || field;
    return res.status(409).json({
      success: false,
      message: `${label} already exists`,
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return res.status(400).json({
      success: false,
      message: details[0]?.message || 'Validation failed',
      errors: details,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: err.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid authentication token',
    });
  }

  if (err instanceof AppError || err.isOperational) {
    const payload = {
      success: false,
      message: err.message,
    };
    if (err.errors) {
      payload.errors = err.errors;
    }
    return res.status(err.statusCode || 500).json(payload);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
