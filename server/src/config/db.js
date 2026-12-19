const mongoose = require('mongoose');

async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MongoDB connection URI is missing.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  }

  return connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

function getDBHealth() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  const readyState = mongoose.connection.readyState;
  return {
    status: stateMap[readyState] || 'unknown',
    readyState,
    isHealthy: readyState === 1
  };
}

module.exports = { connectDB, disconnectDB, getDBHealth };
