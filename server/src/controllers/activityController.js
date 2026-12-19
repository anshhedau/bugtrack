const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const { ACTIVITY_ACTIONS } = require('../constants/enums');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { findIssueByIdOrKey } = require('../utils/findIssue');

const listActivities = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { limit: 20 });
  const filter = {};

  if (req.query.action) {
    if (!ACTIVITY_ACTIONS.includes(req.query.action)) {
      throw ApiError.badRequest('Invalid activity action filter', null, 'INVALID_ACTION');
    }
    filter.action = req.query.action;
  }

  if (req.query.actor) {
    if (!mongoose.Types.ObjectId.isValid(req.query.actor)) {
      throw ApiError.badRequest('Invalid actor ID', null, 'INVALID_ID');
    }
    filter.actor = req.query.actor;
  }

  if (req.query.issueId) {
    const issue = await findIssueByIdOrKey(req.query.issueId);
    filter.issue = issue._id;
  }

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name email role')
      .populate('issue', 'key title status priority')
      .lean(),
    Activity.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    data: activities,
    pagination: buildPaginationMeta(total, page, limit)
  });
});

const listIssueActivities = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.issueId);
  const { page, limit, skip } = parsePagination(req.query, { limit: 30 });

  const filter = { issue: issue._id };
  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name email role')
      .lean(),
    Activity.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    data: activities,
    pagination: buildPaginationMeta(total, page, limit)
  });
});

module.exports = { listActivities, listIssueActivities };
