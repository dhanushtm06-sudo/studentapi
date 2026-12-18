const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { getDatabaseStatus } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const createAuthRouter = require('./routes/authRoutes');
const contactRoutes = require('./routes/contactRoutes');
const { AppError, notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

function parseAllowedOrigins() {
  const raw = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function createApp(options = {}) {
  const app = express();
  const allowedOrigins = options.allowedOrigins || parseAllowedOrigins();

  app.disable('x-powered-by');
  app.use(helmet());

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests without an Origin header (e.g., curl, Postman, server-to-server)
        if (!origin) {
          return callback(null, true);
        }
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError('Origin not allowed by CORS policy', 403));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(cookieParser());

  // Safe development request logger (never logs request bodies, passwords, or tokens)
  if (process.env.NODE_ENV !== 'test') {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
      });
      next();
    });
  }

  // CSRF check for cookie-authenticated endpoints (/refresh and /logout)
  const verifyCookieCsrf = (req, _res, next) => {
    const usesCookie = Boolean(req.cookies && req.cookies.refreshToken);
    if (!usesCookie) {
      return next();
    }
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.includes(origin)) {
      return next(new AppError('CSRF validation failed: untrusted origin', 403));
    }
    if (!origin && req.headers['sec-fetch-site'] === 'cross-site') {
      return next(new AppError('CSRF validation failed: cross-site request rejected', 403));
    }
    return next();
  };

  const authRateLimitMax =
    typeof options.authRateLimitMax === 'number'
      ? options.authRateLimitMax
      : Number(process.env.AUTH_RATE_LIMIT_MAX) || 30;

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: authRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication requests. Please try again later.',
    },
  });

  app.get('/health', (_req, res) => {
    const port = Number(process.env.PORT) || 3001;
    res.status(200).json({
      status: 'ok',
      port,
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(authLimiter, verifyCookieCsrf));
  app.use('/api/students', studentRoutes);
  app.use('/api/contact', contactRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
  parseAllowedOrigins,
};
