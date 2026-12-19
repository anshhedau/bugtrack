const Issue = require('../models/Issue');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Counter = require('../models/Counter');
const { ROLES, ALLOWED_ISSUE_SORT_FIELDS } = require('../constants/enums');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { escapeRegex } = require('../utils/sanitize');
const { logActivity } = require('../utils/activityLogger');
const { findIssueByIdOrKey } = require('../utils/findIssue');

const PRIORITY_RANK = { low: 1, medium: 2, high: 3, critical: 4 };

const populateIssue = (query) =>
  query
    .populate('reporter', 'name email role department jobTitle isActive')
    .populate('assignee', 'name email role department jobTitle isActive');

function buildIssueFilter(query) {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.type) filter.type = query.type;
  if (query.severity) filter.severity = query.severity;
  if (query.environment) filter.environment = query.environment;
  if (query.reporter) filter.reporter = query.reporter;

  if (query.assignee === 'unassigned') {
    filter.assignee = null;
  } else if (query.assignee) {
    filter.assignee = query.assignee;
  }

  if (query.label && String(query.label).trim()) {
    filter.labels = String(query.label).trim().toLowerCase();
  }

  if (query.search && String(query.search).trim()) {
    const pattern = new RegExp(escapeRegex(String(query.search).trim()), 'i');
    filter.$or = [
      { key: pattern },
      { title: pattern },
      { description: pattern },
      { labels: pattern }
    ];
  }

  return filter;
}

const listIssues = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { limit: 10 });
  const filter = buildIssueFilter(req.query);

  const sortField = ALLOWED_ISSUE_SORT_FIELDS.includes(req.query.sortBy)
    ? req.query.sortBy
    : 'createdAt';
  const sortDirection = req.query.sortOrder === 'asc' ? 1 : -1;

  let issues;
  let total;

  if (sortField === 'priority') {
    // Weight priorities numerically so sorting matches urgency instead of A-Z
    const [result] = await Issue.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'critical'] }, then: PRIORITY_RANK.critical },
                { case: { $eq: ['$priority', 'high'] }, then: PRIORITY_RANK.high },
                { case: { $eq: ['$priority', 'medium'] }, then: PRIORITY_RANK.medium },
                { case: { $eq: ['$priority', 'low'] }, then: PRIORITY_RANK.low }
              ],
              default: 0
            }
          }
        }
      },
      { $sort: { priorityRank: sortDirection, createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          items: [{ $skip: skip }, { $limit: limit }, { $project: { priorityRank: 0, __v: 0 } }]
        }
      }
    ]);

    total = result?.metadata?.[0]?.total || 0;
    const rawItems = result?.items || [];
    issues = await Issue.populate(rawItems, [
      { path: 'reporter', select: 'name email role department jobTitle isActive' },
      { path: 'assignee', select: 'name email role department jobTitle isActive' }
    ]);
  } else {
    const sort = { [sortField]: sortDirection };
    if (sortField !== 'createdAt') {
      sort.createdAt = -1;
    }

    [issues, total] = await Promise.all([
      populateIssue(Issue.find(filter).sort(sort).skip(skip).limit(limit)).lean(),
      Issue.countDocuments(filter)
    ]);
  }

  res.status(200).json({
    success: true,
    data: issues,
    pagination: buildPaginationMeta(total, page, limit)
  });
});

const getIssue = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.id, { populate: true });
  res.status(200).json({
    success: true,
    data: issue
  });
});

const createIssue = asyncHandler(async (req, res) => {
  const { title, description, type, priority, severity, environment, labels, assignee, dueDate } =
    req.body;

  let validatedAssignee = null;
  if (assignee) {
    // Only managers/admins can assign to someone else; devs can pick up for themselves
    const isSelfAssign = assignee === req.user._id.toString();
    if (
      ![ROLES.ADMIN, ROLES.MANAGER].includes(req.user.role) &&
      !(req.user.role === ROLES.DEVELOPER && isSelfAssign)
    ) {
      throw ApiError.forbidden(
        'You do not have permission to assign this issue to another user.',
        'ASSIGN_FORBIDDEN'
      );
    }

    const assigneeUser = await User.findOne({ _id: assignee, isActive: true });
    if (!assigneeUser) {
      throw ApiError.badRequest('Selected assignee does not exist or is inactive', null, 'INVALID_ASSIGNEE');
    }
    validatedAssignee = assigneeUser;
  }

  const seq = await Counter.getNextSequence('issue');
  const key = `BT-${seq}`;

  const issue = await Issue.create({
    key,
    title,
    description,
    type: type || 'bug',
    priority: priority || 'medium',
    severity: severity || null,
    environment: environment || 'production',
    labels: labels || [],
    reporter: req.user._id,
    assignee: validatedAssignee ? validatedAssignee._id : null,
    dueDate: dueDate || null
  });

  await logActivity({
    issue: issue._id,
    actor: req.user._id,
    action: 'issue_created',
    summary: `${req.user.name} created ${issue.key}: ${issue.title}`,
    metadata: {
      issueKey: issue.key,
      type: issue.type,
      priority: issue.priority
    }
  });

  if (validatedAssignee) {
    await logActivity({
      issue: issue._id,
      actor: req.user._id,
      action: 'issue_assigned',
      summary: `${req.user.name} assigned ${issue.key} to ${validatedAssignee.name}`,
      metadata: {
        issueKey: issue.key,
        field: 'assignee',
        from: null,
        to: validatedAssignee.name
      }
    });
  }

  const populated = await populateIssue(Issue.findById(issue._id)).lean();

  res.status(201).json({
    success: true,
    data: populated
  });
});

function canEditIssue(user, issue) {
  if ([ROLES.ADMIN, ROLES.MANAGER].includes(user.role)) return true;
  const isReporter = issue.reporter.toString() === user._id.toString();
  const isAssignee = issue.assignee && issue.assignee.toString() === user._id.toString();

  if (user.role === ROLES.DEVELOPER) {
    return isReporter || isAssignee;
  }
  if (user.role === ROLES.REPORTER) {
    return isReporter && issue.status === 'open';
  }
  return false;
}

const updateIssue = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.id);

  if (!canEditIssue(req.user, issue)) {
    throw ApiError.forbidden('You do not have permission to edit this issue.', 'ISSUE_EDIT_FORBIDDEN');
  }

  const statusChanged = req.body.status !== undefined && req.body.status !== issue.status;

  if (statusChanged && req.user.role === ROLES.REPORTER) {
    throw ApiError.forbidden(
      'Reporters cannot change issue status. Contact a developer or manager.',
      'STATUS_CHANGE_FORBIDDEN'
    );
  }

  const allowedFields = [
    'title',
    'description',
    'type',
    'priority',
    'status',
    'severity',
    'environment',
    'labels',
    'dueDate'
  ];

  const activityEntries = [];
  const updatedFieldNames = [];

  for (const field of allowedFields) {
    if (req.body[field] === undefined) continue;

    const incomingValue = req.body[field] === '' ? null : req.body[field];
    const previousValue = issue[field];

    if (field === 'status' && incomingValue !== previousValue) {
      activityEntries.push({
        issue: issue._id,
        actor: req.user._id,
        action: 'status_changed',
        summary: `${req.user.name} changed status of ${issue.key} from ${previousValue.replace('_', ' ')} to ${incomingValue.replace('_', ' ')}`,
        metadata: { issueKey: issue.key, field: 'status', from: previousValue, to: incomingValue }
      });
    } else if (field === 'priority' && incomingValue !== previousValue) {
      activityEntries.push({
        issue: issue._id,
        actor: req.user._id,
        action: 'priority_changed',
        summary: `${req.user.name} changed priority of ${issue.key} from ${previousValue} to ${incomingValue}`,
        metadata: { issueKey: issue.key, field: 'priority', from: previousValue, to: incomingValue }
      });
    } else if (JSON.stringify(previousValue) !== JSON.stringify(incomingValue)) {
      updatedFieldNames.push(field);
    }

    issue[field] = incomingValue;
  }

  if (updatedFieldNames.length > 0) {
    activityEntries.push({
      issue: issue._id,
      actor: req.user._id,
      action: 'issue_updated',
      summary: `${req.user.name} updated ${updatedFieldNames.join(', ')} on ${issue.key}`,
      metadata: { issueKey: issue.key, fields: updatedFieldNames }
    });
  }

  await issue.save();

  for (const entry of activityEntries) {
    await logActivity(entry);
  }

  const populated = await populateIssue(Issue.findById(issue._id)).lean();

  res.status(200).json({
    success: true,
    data: populated
  });
});

const assignIssue = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.id);
  const rawAssigneeId = req.body.assigneeId || null;

  const isPrivileged = [ROLES.ADMIN, ROLES.MANAGER].includes(req.user.role);
  const isDeveloperSelfAssign =
    req.user.role === ROLES.DEVELOPER &&
    !issue.assignee &&
    rawAssigneeId === req.user._id.toString();

  if (!isPrivileged && !isDeveloperSelfAssign) {
    throw ApiError.forbidden(
      'Only managers or admins can reassign issues. Developers may self-assign unassigned issues.',
      'ASSIGN_FORBIDDEN'
    );
  }

  let newAssignee = null;
  if (rawAssigneeId) {
    newAssignee = await User.findOne({ _id: rawAssigneeId, isActive: true });
    if (!newAssignee) {
      throw ApiError.badRequest('Target assignee does not exist or is inactive.', null, 'INVALID_ASSIGNEE');
    }
  }

  const previousAssignee = issue.assignee
    ? await User.findById(issue.assignee).select('name').lean()
    : null;

  const prevId = issue.assignee ? issue.assignee.toString() : null;
  const nextId = newAssignee ? newAssignee._id.toString() : null;

  if (prevId !== nextId) {
    issue.assignee = newAssignee ? newAssignee._id : null;
    await issue.save();

    const summary = newAssignee
      ? `${req.user.name} assigned ${issue.key} to ${newAssignee.name}`
      : `${req.user.name} unassigned ${issue.key}`;

    await logActivity({
      issue: issue._id,
      actor: req.user._id,
      action: 'issue_assigned',
      summary,
      metadata: {
        issueKey: issue.key,
        field: 'assignee',
        from: previousAssignee ? previousAssignee.name : null,
        to: newAssignee ? newAssignee.name : null
      }
    });
  }

  const populated = await populateIssue(Issue.findById(issue._id)).lean();

  res.status(200).json({
    success: true,
    data: populated
  });
});

const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.id);

  await Promise.all([
    Comment.deleteMany({ issue: issue._id }),
    Activity.deleteMany({ issue: issue._id }),
    Issue.deleteOne({ _id: issue._id })
  ]);

  await logActivity({
    issue: null,
    actor: req.user._id,
    action: 'issue_deleted',
    summary: `${req.user.name} deleted ${issue.key}: ${issue.title}`,
    metadata: { issueKey: issue.key, title: issue.title }
  });

  res.status(200).json({
    success: true,
    data: {
      message: `Issue ${issue.key} deleted successfully`,
      deletedId: issue._id.toString(),
      deletedKey: issue.key
    }
  });
});

module.exports = {
  listIssues,
  getIssue,
  createIssue,
  updateIssue,
  assignIssue,
  deleteIssue
};
