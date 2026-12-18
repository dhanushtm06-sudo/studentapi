const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');

const MAX_STORED_TOKENS = 20;

function getAccessSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters.');
  }
  return secret;
}

function getRefreshSecret() {
  if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.trim().length >= 16) {
    return process.env.JWT_REFRESH_SECRET;
  }
  // Domain-separated key derived from JWT_SECRET when separate secret is omitted
  return crypto.createHmac('sha256', getAccessSecret()).update('student-api-refresh-v1').digest('hex');
}

function getAccessExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '7d';
}

function getRefreshExpiresIn() {
  return process.env.JWT_REFRESH_EXPIRES_IN || '7d';
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      type: 'access',
    },
    getAccessSecret(),
    { expiresIn: getAccessExpiresIn() }
  );
}

function verifyAccessToken(token) {
  const decoded = jwt.verify(token, getAccessSecret());
  if (decoded.type !== 'access') {
    throw new AppError('Invalid token type.', 401);
  }
  return decoded;
}

function generateRefreshToken(user, tokenId) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      jti: tokenId,
      type: 'refresh',
    },
    getRefreshSecret(),
    { expiresIn: getRefreshExpiresIn() }
  );
}

function computeTokenExpiry(token) {
  const decoded = jwt.decode(token);
  if (decoded && typeof decoded.exp === 'number') {
    return new Date(decoded.exp * 1000);
  }
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

function pruneRefreshTokens(tokens) {
  const now = new Date();
  const validOrRecent = tokens.filter((entry) => entry.expiresAt > now);
  if (validOrRecent.length <= MAX_STORED_TOKENS) {
    return validOrRecent;
  }
  return validOrRecent.slice(-MAX_STORED_TOKENS);
}

async function issueTokenPair(userId) {
  const user = await User.findById(userId).select('+refreshTokens');
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const tokenId = crypto.randomUUID();
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user, tokenId);

  user.refreshTokens = pruneRefreshTokens(user.refreshTokens || []);
  user.refreshTokens.push({
    tokenId,
    tokenHash: hashToken(refreshToken),
    expiresAt: computeTokenExpiry(refreshToken),
  });

  await user.save();

  return {
    user,
    accessToken,
    refreshToken,
  };
}

async function rotateRefreshToken(rawRefreshToken) {
  if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
    throw new AppError('Refresh token is required.', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(rawRefreshToken, getRefreshSecret());
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Refresh token has expired.', 401);
    }
    throw new AppError('Invalid refresh token.', 401);
  }

  if (decoded.type !== 'refresh' || !decoded.sub || !decoded.jti) {
    throw new AppError('Invalid refresh token payload.', 401);
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) {
    throw new AppError('Invalid refresh session.', 401);
  }

  const incomingHash = hashToken(rawRefreshToken);
  const record = (user.refreshTokens || []).find((entry) => entry.tokenId === decoded.jti);

  if (!record || record.tokenHash !== incomingHash) {
    throw new AppError('Refresh token is not recognized.', 401);
  }

  // Reuse detection: if an already-revoked token is replayed, revoke all active tokens
  if (record.revokedAt) {
    const now = new Date();
    for (const entry of user.refreshTokens) {
      if (!entry.revokedAt) {
        entry.revokedAt = now;
      }
    }
    await user.save();
    throw new AppError('Refresh token has already been revoked. Please sign in again.', 401);
  }

  if (record.expiresAt <= new Date()) {
    throw new AppError('Refresh token has expired.', 401);
  }

  const newTokenId = crypto.randomUUID();
  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user, newTokenId);

  record.revokedAt = new Date();
  record.replacedByTokenId = newTokenId;

  user.refreshTokens = pruneRefreshTokens(user.refreshTokens);
  user.refreshTokens.push({
    tokenId: newTokenId,
    tokenHash: hashToken(newRefreshToken),
    expiresAt: computeTokenExpiry(newRefreshToken),
  });

  await user.save();

  return {
    user,
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
}

async function revokeRefreshToken(rawRefreshToken) {
  if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
    return;
  }

  let decoded;
  try {
    decoded = jwt.verify(rawRefreshToken, getRefreshSecret(), { ignoreExpiration: true });
  } catch {
    return;
  }

  if (!decoded || decoded.type !== 'refresh' || !decoded.sub || !decoded.jti) {
    return;
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) {
    return;
  }

  const incomingHash = hashToken(rawRefreshToken);
  const record = (user.refreshTokens || []).find(
    (entry) => entry.tokenId === decoded.jti && entry.tokenHash === incomingHash
  );

  if (record && !record.revokedAt) {
    record.revokedAt = new Date();
    await user.save();
  }
}

module.exports = {
  generateAccessToken,
  verifyAccessToken,
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
  hashToken,
};
