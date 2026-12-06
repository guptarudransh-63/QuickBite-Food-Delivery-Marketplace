import mongoose from 'mongoose';

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/quickbite_test';

export const startTestDb = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await mongoose.connect(TEST_MONGO_URI);
  return { uri: TEST_MONGO_URI };
};

export const stopTestDb = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      if (mongoose.connection.db) {
        await mongoose.connection.db.dropDatabase();
      }
      await mongoose.disconnect();
    }
  } catch (err) {
    console.error('Error stopping test db:', err);
  }
};
