const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const { createApp } = require('../app');
const User = require('../models/User');
const {
  setupTestDatabase,
  clearTestDatabase,
  teardownTestDatabase,
  createAuthenticatedTestUser,
} = require('./testHelper');

describe('JWT Authentication, Refresh Rotation, Security Headers & Rate Limiting', () => {
  let app;

  before(async () => {
    await setupTestDatabase();
    app = createApp({ authRateLimitMax: 200 });
  });

  after(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  it('POST /api/auth/register hashes password and never returns passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Meera Iyer',
      email: 'Meera.Iyer@College.EDU',
      password: 'StrongPassword!99',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.email, 'meera.iyer@college.edu');
    assert.equal(res.body.data.user.passwordHash, undefined);

    const stored = await User.findOne({ email: 'meera.iyer@college.edu' }).select('+passwordHash');
    assert.ok(stored);
    assert.notEqual(stored.passwordHash, 'StrongPassword!99');
    assert.ok(stored.passwordHash.startsWith('$2'));

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'meera.iyer@college.edu',
      password: 'StrongPassword!99',
    });
    assert.equal(dupRes.status, 409);
  });

  it('POST /api/auth/login returns access token, refresh token, cookie, and rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Kabir Verma',
      email: 'kabir@college.edu',
      password: 'ValidPassword123!',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'kabir@college.edu',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.status, 401);

    const unknownLogin = await request(app).post('/api/auth/login').send({
      email: 'unknown@college.edu',
      password: 'WrongPassword!',
    });
    assert.equal(unknownLogin.status, 401);
    assert.equal(badLogin.body.message, unknownLogin.body.message);

    const okLogin = await request(app).post('/api/auth/login').send({
      email: 'kabir@college.edu',
      password: 'ValidPassword123!',
    });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.body.data.accessToken);
    assert.ok(okLogin.body.data.refreshToken);
    const setCookies = okLogin.headers['set-cookie'] || [];
    assert.ok(setCookies.some((c) => c.startsWith('refreshToken=') && c.includes('HttpOnly')));
  });

  it('Protected student write endpoints reject missing, invalid, and expired access tokens', async () => {
    const payload = {
      name: 'Unauthorized Student',
      rollNumber: '23CS777',
      email: 'unauth@college.edu',
    };

    const noToken = await request(app).post('/api/students').send(payload);
    assert.equal(noToken.status, 401);

    const badToken = await request(app)
      .post('/api/students')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .send(payload);
    assert.equal(badToken.status, 401);

    const expiredToken = jwt.sign(
      { sub: '64b64c4f5311236168a109ca', email: 'a@b.com', role: 'user', type: 'access' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .delete('/api/students/64b64c4f5311236168a109ca')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);
  });

  it('Refresh token rotation issues new tokens and rejects reuse of old refresh token', async () => {
    const auth = await createAuthenticatedTestUser(request, app);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: auth.refreshToken });

    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.body.data.accessToken);
    assert.ok(refreshRes.body.data.refreshToken);
    assert.notEqual(refreshRes.body.data.refreshToken, auth.refreshToken);

    // Reusing the already-rotated old token must fail with 401 and revoke active session
    const replayRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: auth.refreshToken });
    assert.equal(replayRes.status, 401);

    // Because reuse detection revokes active tokens, the rotated token is also invalidated
    const afterReplayRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: refreshRes.body.data.refreshToken });
    assert.equal(afterReplayRes.status, 401);
  });

  it('Logout revokes the refresh session so subsequent refresh fails', async () => {
    const auth = await createAuthenticatedTestUser(request, app);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken: auth.refreshToken });
    assert.equal(logoutRes.status, 200);

    const refreshAfterLogout = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: auth.refreshToken });
    assert.equal(refreshAfterLogout.status, 401);
  });

  it('Enforces Helmet headers, CORS allowlist, and rate limiting on /api/auth', async () => {
    const limitedApp = createApp({
      authRateLimitMax: 3,
      allowedOrigins: ['http://localhost:5173'],
    });

    // Helmet header check + allowed origin
    const allowedRes = await request(limitedApp)
      .get('/health')
      .set('Origin', 'http://localhost:5173');
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers['x-content-type-options'], 'nosniff');
    assert.equal(allowedRes.headers['access-control-allow-origin'], 'http://localhost:5173');

    // Disallowed CORS origin
    const blockedCors = await request(limitedApp)
      .get('/health')
      .set('Origin', 'https://evil-origin.example');
    assert.equal(blockedCors.status, 403);

    // Rate limit enforcement after 3 auth attempts
    for (let i = 0; i < 3; i += 1) {
      await request(limitedApp).post('/api/auth/login').send({
        email: 'nobody@college.edu',
        password: 'wrong',
      });
    }
    const fourthAttempt = await request(limitedApp).post('/api/auth/login').send({
      email: 'nobody@college.edu',
      password: 'wrong',
    });
    assert.equal(fourthAttempt.status, 429);
  });
});
