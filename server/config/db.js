const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose.
 * Throws if connection fails so caller can abort server startup.
 */
async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured.');
  }

  mongoose.set('strictQuery', true);

  const options = {
    serverSelectionTimeoutMS: 30000,
  };

  if (process.env.MONGODB_IP_FAMILY === '4' || process.env.MONGODB_IP_FAMILY === '6') {
    options.family = Number(process.env.MONGODB_IP_FAMILY);
  }

  const connection = await mongoose.connect(uri, options);

  return connection;
}

/**
 * Close the active MongoDB connection gracefully.
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Map Mongoose connection readyState to a readable status string.
 */
function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
};
