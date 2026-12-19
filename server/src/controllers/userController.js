const mongoose = require('mongoose');
const User = require('../models/User');
const Issue = require('../models/Issue');
const { ROLES, RESOLVED_STATUSES } = require('../constants/enums');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex } = require('../utils/sanitize');
const { logActivity } = require('../utils/activityLogger');

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { limit: 20 });
  const filter = {};

  if (req.query.role) {
    filter.role = req.query.role;
  }

  if (req.query.isActive === 'true') {
    filter.isActive = true;
  } else if (req.query.isActive === 'false') {
    filter.isActive = false;
  }

  if (req.query.search && String(req.query.search).trim()) {
    const pattern = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { department: pattern }, { jobTitle: pattern }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);

  const userIds = users.map((u) => u._id);

  const [assignedCounts, reportedCounts] = await Promise.all([
    Issue.aggregate([
      {
        $match: {
          assignee: { $in: userIds },
          status: { $nin: RESOLVED_STATUSES }
        }
      },
      { $group: { _id: '$assignee', count: { $sum: 1 } } }
    ]),
    Issue.aggregate([
      { $match: { reporter: { $in: userIds } } },
      { $group: { _id: '$reporter', count: { $sum: 1 } } }
    ])
  ]);

  const assignedMap = new Map(assignedCounts.map((r) => [r._id.toString(), r.count]));
  const reportedMap = new Map(reportedCounts.map((r) => [r._id.toString(), r.count]));

  const data = users.map((u) => ({
    ...u,
    openAssignedCount: assignedMap.get(u._id.toString()) || 0,
    reportedCount: reportedMap.get(u._id.toString()) || 0
  }));

  res.status(200).json({
    success: true,
    data,
    pagination: buildPaginationMeta(total, page, limit)
  });
});

const listAssignableUsers = asyncHandler(async (_req, res) => {
  const users = await User.find({ isActive: true })
    .select('name email role department jobTitle')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: users
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  const [openAssignedCount, reportedCount] = await Promise.all([
    Issue.countDocuments({ assignee: user._id, status: { $nin: RESOLVED_STATUSES } }),
    Issue.countDocuments({ reporter: user._id })
  ]);

  res.status(200).json({
    success: true,
    data: { ...user, openAssignedCount, reportedCount }
  });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  const previousRole = user.role;
  if (previousRole === role) {
    return res.status(200).json({
      success: true,
      data: { user: user.toJSON() }
    });
  }

  // Keep at least one active admin so the workspace can't lock itself out
  if (previousRole === ROLES.ADMIN && role !== ROLES.ADMIN && user.isActive) {
    const activeAdminCount = await User.countDocuments({ role: ROLES.ADMIN, isActive: true });
    if (activeAdminCount <= 1) {
      throw ApiError.badRequest(
        'Cannot demote the last active administrator.',
        null,
        'LAST_ADMIN_REQUIRED'
      );
    }
  }

  user.role = role;
  await user.save();

  await logActivity({
    actor: req.user._id,
    action: 'user_role_changed',
    summary: `${req.user.name} changed ${user.name}'s role from ${previousRole} to ${role}`,
    metadata: {
      targetUserId: user._id.toString(),
      targetUserName: user.name,
      from: previousRole,
      to: role
    }
  });

  return res.status(200).json({
    success: true,
    data: { user: user.toJSON() }
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const targetId = req.params.id;

  if (mongoose.Types.ObjectId.isValid(targetId) && req.user._id.equals(targetId) && !isActive) {
    throw ApiError.badRequest(
      'You cannot deactivate your own account.',
      null,
      'SELF_DEACTIVATION_BLOCKED'
    );
  }

  const user = await User.findById(targetId);
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  if (user.isActive === isActive) {
    return res.status(200).json({
      success: true,
      data: { user: user.toJSON() }
    });
  }

  if (user.role === ROLES.ADMIN && !isActive) {
    const activeAdminCount = await User.countDocuments({ role: ROLES.ADMIN, isActive: true });
    if (activeAdminCount <= 1) {
      throw ApiError.badRequest(
        'Cannot deactivate the last active administrator.',
        null,
        'LAST_ADMIN_REQUIRED'
      );
    }
  }

  user.isActive = isActive;
  await user.save();

  await logActivity({
    actor: req.user._id,
    action: 'user_status_changed',
    summary: `${req.user.name} ${isActive ? 'reactivated' : 'deactivated'} ${user.name}`,
    metadata: {
      targetUserId: user._id.toString(),
      targetUserName: user.name,
      from: !isActive,
      to: isActive
    }
  });

  return res.status(200).json({
    success: true,
    data: { user: user.toJSON() }
  });
});

module.exports = {
  listUsers,
  listAssignableUsers,
  getUserById,
  updateUserRole,
  updateUserStatus
};
