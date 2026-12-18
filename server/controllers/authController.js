const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');
const {
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
} = require('../services/tokenService');

const REFRESH_COOKIE_NAME = 'refreshToken';
const BCRYPT_ROUNDS = 12;

function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function setRefreshCookie(res, refreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
  });
}

function extractRefreshToken(req) {
  if (req.cookies && typeof req.cookies[REFRESH_COOKIE_NAME] === 'string') {
    return req.cookies[REFRESH_COOKIE_NAME];
  }
  if (req.body && typeof req.body.refreshToken === 'string') {
    return req.body.refreshToken;
  }
  return null;
}

async function register(req, res, next) {
  try {
    const name = String(req.body.name).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError('Email address is already registered', 409));
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'user',
    });

    return res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    const user = await User.findOne({ email }).select('+passwordHash');
    const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !passwordMatches) {
      return next(new AppError('Invalid email or password', 401));
    }

    const { accessToken, refreshToken, user: updatedUser } = await issueTokenPair(user._id);
    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      success: true,
      data: {
        user: updatedUser.toJSON(),
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const incomingToken = extractRefreshToken(req);
    if (!incomingToken) {
      return next(new AppError('Refresh token is missing', 401));
    }

    const { accessToken, refreshToken, user } = await rotateRefreshToken(incomingToken);
    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    clearRefreshCookie(res);
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const incomingToken = extractRefreshToken(req);
    if (incomingToken) {
      await revokeRefreshToken(incomingToken);
    }
    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    return next(err);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new AppError('Authenticated user no longer exists', 401));
    }
    return res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  getCurrentUser,
};
