const { env } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const { ROLES } = require('../constants/enums');

async function createAdmin() {
  const name = (process.env.ADMIN_NAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!env.mongoUri) {
    throw new Error('MONGO_URI is required.');
  }
  if (!name || !email || !password) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD environment variables are required.');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  await connectDB(env.mongoUri);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = ROLES.ADMIN;
    existing.isActive = true;
    await existing.save();
    console.log(`Promoted existing account to active admin: ${existing.email}`);
  } else {
    const admin = await User.create({
      name,
      email,
      passwordHash: password,
      role: ROLES.ADMIN,
      department: process.env.ADMIN_DEPARTMENT || 'Engineering',
      jobTitle: process.env.ADMIN_JOB_TITLE || 'Administrator'
    });
    console.log(`Created admin account: ${admin.email}`);
  }

  await disconnectDB();
}

createAdmin().catch(async (err) => {
  console.error('Failed to bootstrap admin:', err.message);
  await disconnectDB();
  process.exit(1);
});
