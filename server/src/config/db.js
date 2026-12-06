import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer = null;

export const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI;

    if (!mongoUri || process.env.USE_MEMORY_DB === 'true') {
      console.log('⚡ Initializing in-memory MongoDB server for zero-setup execution...');
      process.env.MONGOMS_SYSTEM_BINARY = process.env.MONGOMS_SYSTEM_BINARY || '/opt/homebrew/bin/mongod';
      mongoMemoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'quickbite',
          storageEngine: 'wiredTiger'
        }
      });
      mongoUri = mongoMemoryServer.getUri();
      console.log(`✅ In-memory MongoDB running at: ${mongoUri}`);
    }

    await mongoose.connect(mongoUri);
    console.log(`🍃 Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return mongoose.connection;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoMemoryServer) {
      await mongoMemoryServer.stop();
    }
  } catch (error) {
    console.error('Error disconnecting MongoDB:', error);
  }
};
