const mongoose = require('mongoose');
const config = require('./index');

mongoose.set('strictQuery', true);

// Do not buffer queries forever if the DB is down; fail fast instead
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    await mongoose.connect(config.db.uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      autoIndex: !config.isProduction, // build indexes automatically only in development
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));
mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));

const disconnectDB = async () => {
  await mongoose.connection.close();
  console.log('MongoDB connection closed');
};

module.exports = { connectDB, disconnectDB };
