const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

const connectDB = async () => {
  try {
    let uri = process.env.MONGO_URI || 'mongodb://localhost:27017/shopez';

    // Try to connect to the provided URI first
    try {
      console.log('🔄 Attempting to connect to MongoDB...');
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
      console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
      return false;
    } catch (err) {
      console.log('⚠️ Failed to connect to local MongoDB. Starting in-memory database for development...');
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
      
      await mongoose.connect(uri);
      console.log(`✅ In-Memory MongoDB Connected: ${mongoose.connection.host}`);
      return true;
    }
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
