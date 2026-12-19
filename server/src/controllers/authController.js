const User = require('../models/User');
const { ROLES } = require('../constants/enums');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');
const { logActivity } = require('../utils/activityLogger');

const buildAuthResponse = (user) => {
  const token = signToken({ sub: user._id.toString(), role: user.role });
  return { user: user.toJSON(), token };
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, department, jobTitle } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'EMAIL_IN_USE');
  }

  // Force reporter role on self-registration so clients cannot escalate privileges
  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role: ROLES.REPORTER,
    department: department || 'Engineering',
    jobTitle: jobTitle || '',
    lastLoginAt: new Date()
  });

  await logActivity({
    actor: user._id,
    action: 'user_registered',
    summary: `${user.name} joined BugTrack`,
    metadata: { role: user.role }
  });

  res.status(201).json({
    success: true,
    data: buildAuthResponse(user)
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw ApiError.forbidden(
      'Your account has been deactivated. Contact an administrator.',
      'ACCOUNT_INACTIVE'
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    data: buildAuthResponse(user)
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user.toJSON() }
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowedUpdates = ['name', 'department', 'jobTitle'];
  const updates = {};

  for (const field of allowedUpdates) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: { user: user.toJSON() }
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isCurrentValid = await user.comparePassword(currentPassword);
  if (!isCurrentValid) {
    throw ApiError.unauthorized('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    data: { message: 'Password updated successfully' }
  });
});

module.exports = { register, login, getMe, updateMe, changePassword };
