const User = require('../src/models/User');
const { signToken } = require('../src/utils/jwt');

async function createUserWithToken(overrides = {}) {
  const defaults = {
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random().toString(16).slice(2)}@bugtrack.test`,
    passwordHash: 'StrongPass1',
    role: 'reporter',
    department: 'Engineering',
    jobTitle: 'Engineer',
    isActive: true
  };

  const user = await User.create({ ...defaults, ...overrides });
  const token = signToken({ sub: user._id.toString(), role: user.role });

  return { user, token };
}

module.exports = { createUserWithToken };
