const mongoose = require('mongoose');
const Issue = require('../models/Issue');
const ApiError = require('../utils/ApiError');

const ISSUE_KEY_REGEX = /^BT-\d+$/i;

async function findIssueByIdOrKey(idOrKey, { populate = false } = {}) {
  let query;
  if (mongoose.Types.ObjectId.isValid(idOrKey)) {
    query = Issue.findById(idOrKey);
  } else if (ISSUE_KEY_REGEX.test(String(idOrKey))) {
    query = Issue.findOne({ key: String(idOrKey).toUpperCase() });
  } else {
    throw ApiError.badRequest('Invalid issue ID or key format', null, 'INVALID_ID');
  }

  if (populate) {
    query = query
      .populate('reporter', 'name email role department jobTitle isActive')
      .populate('assignee', 'name email role department jobTitle isActive');
  }

  const issue = await query;
  if (!issue) {
    throw ApiError.notFound('Issue not found', 'ISSUE_NOT_FOUND');
  }

  return issue;
}

module.exports = { findIssueByIdOrKey };
