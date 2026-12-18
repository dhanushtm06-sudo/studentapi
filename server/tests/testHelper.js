const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const User = require('../models/User');

let mongoServer;

async function setupTestDatabase() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_basdli507_testing_12345';
  process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_basdli507_testing_67890';
  process.env.JWT_EXPIRES_IN = '7d';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await connectDatabase(uri);
}

async function clearTestDatabase() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function teardownTestDatabase() {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

async function createAuthenticatedTestUser(request, app, overrides = {}) {
  const email = overrides.email || 'tester@college.edu';
  const password = overrides.password || 'SecurePass123!';
  const name = overrides.name || 'Test User';

  const passwordHash = await bcrypt.hash(password, 4);
  await User.create({
    name,
    email,
    passwordHash,
    role: overrides.role || 'user',
  });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email, password });

  return {
    accessToken: loginRes.body.data.accessToken,
    refreshToken: loginRes.body.data.refreshToken,
    user: loginRes.body.data.user,
    cookies: loginRes.headers['set-cookie'],
  };
}

module.exports = {
  setupTestDatabase,
  clearTestDatabase,
  teardownTestDatabase,
  createAuthenticatedTestUser,
};
