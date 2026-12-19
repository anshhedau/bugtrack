const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseClientOrigins = (rawOrigins) => {
  if (!rawOrigins) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5001,
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: parseClientOrigins(process.env.CLIENT_URL)
};

function validateEnv() {
  const errors = [];

  if (!env.isTest && !env.mongoUri) {
    errors.push('MONGO_URI is required.');
  }

  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    errors.push('JWT_SECRET is required and must be at least 32 characters long.');
  }

  if (env.isProduction && env.jwtSecret.includes('replace_with_')) {
    errors.push('JWT_SECRET must be replaced with a cryptographically strong secret in production.');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n- ${errors.join('\n- ')}`);
  }
}

module.exports = { env, validateEnv };
