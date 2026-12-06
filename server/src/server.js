import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { initSockets } from './sockets/socketManager.js';
import { seedDatabase } from './seed/seed.js';
import { User } from './models/User.js';

dotenv.config();

const PORT = process.env.PORT || 5001;

async function startServer() {
  await connectDB();

  // If DB is brand new, auto-seed with rich demo accounts and restaurants
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    console.log('🌱 Database is empty. Seeding initial QuickBite data...');
    await seedDatabase();
  }

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:3000'],
      credentials: true
    }
  });

  initSockets(io);

  server.listen(PORT, () => {
    console.log(`\n🚀 QuickBite Server running at: http://localhost:${PORT}`);
    console.log(`📡 Socket.IO initialized for real-time updates`);
    console.log(`🥗 API Endpoints available at: http://localhost:${PORT}/api/v1\n`);
  });

  return server;
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
