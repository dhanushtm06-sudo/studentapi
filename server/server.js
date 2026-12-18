require('dotenv').config();

const { connectDatabase, disconnectDatabase } = require('./config/db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3001;
const MONGODB_URI = process.env.MONGODB_URI;

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
    console.error('Startup aborted: JWT_SECRET must be set (at least 16 characters) in .env');
    process.exit(1);
  }

  if (!MONGODB_URI) {
    console.error('Startup aborted: MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  try {
    await connectDatabase(MONGODB_URI);
    console.log('MongoDB connected successfully.');
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`Student API server running on http://localhost:${PORT}`);
    console.log(`Health endpoint ready at http://localhost:${PORT}/health`);
  });

  server.on('error', (err) => {
    console.error('Server startup error:', err.message);
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down server gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      console.log('Server and database connections closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
