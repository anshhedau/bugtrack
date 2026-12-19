const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');
const {
  ISSUE_TYPES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_SEVERITIES,
  ISSUE_ENVIRONMENTS,
  ALLOWED_ISSUE_SORT_FIELDS
} = require('../constants/enums');

const ISSUE_KEY_REGEX = /^BT-\d+$/i;

const isValidObjectIdOrKey = (value) =>
  mongoose.Types.ObjectId.isValid(value) || ISSUE_KEY_REGEX.test(String(value));

const issueIdParamValidator = [
  param('id')
    .custom(isValidObjectIdOrKey)
    .withMessage('Invalid issue ID or key')
];

const issueIdRefParamValidator = [
  param('issueId')
    .custom(isValidObjectIdOrKey)
    .withMessage('Invalid issue ID or key')
];

const createIssueValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 4, max: 140 })
    .withMessage('Title must be between 4 and 140 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('type')
    .optional()
    .isIn(ISSUE_TYPES)
    .withMessage(`Type must be one of: ${ISSUE_TYPES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(ISSUE_PRIORITIES)
    .withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
  body('severity')
    .optional({ values: 'null' })
    .isIn(ISSUE_SEVERITIES)
    .withMessage(`Severity must be one of: ${ISSUE_SEVERITIES.join(', ')}`),
  body('environment')
    .optional()
    .isIn(ISSUE_ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ISSUE_ENVIRONMENTS.join(', ')}`),
  body('labels')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Labels must be an array with up to 10 items'),
  body('labels.*')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Each label must be between 1 and 30 characters'),
  body('assignee')
    .optional({ values: 'null' })
    .custom((val) => val === null || val === '' || mongoose.Types.ObjectId.isValid(val))
    .withMessage('Assignee must be a valid user ID or null'),
  body('dueDate')
    .optional({ values: 'null' })
    .custom((val) => val === null || val === '' || !Number.isNaN(Date.parse(val)))
    .withMessage('Due date must be a valid ISO date string')
];

const updateIssueValidator = [
  ...issueIdParamValidator,
  body('title')
    .optional()
    .trim()
    .isLength({ min: 4, max: 140 })
    .withMessage('Title must be between 4 and 140 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('type')
    .optional()
    .isIn(ISSUE_TYPES)
    .withMessage(`Type must be one of: ${ISSUE_TYPES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(ISSUE_PRIORITIES)
    .withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
  body('status')
    .optional()
    .isIn(ISSUE_STATUSES)
    .withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
  body('severity')
    .optional({ values: 'null' })
    .isIn(ISSUE_SEVERITIES)
    .withMessage(`Severity must be one of: ${ISSUE_SEVERITIES.join(', ')}`),
  body('environment')
    .optional()
    .isIn(ISSUE_ENVIRONMENTS)
    .withMessage(`Environment must be one of: ${ISSUE_ENVIRONMENTS.join(', ')}`),
  body('labels')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Labels must be an array with up to 10 items'),
  body('labels.*')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Each label must be between 1 and 30 characters'),
  body('dueDate')
    .optional({ values: 'null' })
    .custom((val) => val === null || val === '' || !Number.isNaN(Date.parse(val)))
    .withMessage('Due date must be a valid ISO date string')
];

const assignIssueValidator = [
  ...issueIdParamValidator,
  body('assigneeId')
    .custom((val) => val === null || val === '' || mongoose.Types.ObjectId.isValid(val))
    .withMessage('assigneeId must be a valid user ID or null')
];

const listIssuesQueryValidator = [
  query('status')
    .optional()
    .isIn([...ISSUE_STATUSES, ''])
    .withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
  query('priority')
    .optional()
    .isIn([...ISSUE_PRIORITIES, ''])
    .withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
  query('type')
    .optional()
    .isIn([...ISSUE_TYPES, ''])
    .withMessage(`Type must be one of: ${ISSUE_TYPES.join(', ')}`),
  query('severity')
    .optional()
    .isIn([...ISSUE_SEVERITIES, ''])
    .withMessage(`Severity must be one of: ${ISSUE_SEVERITIES.join(', ')}`),
  query('environment')
    .optional()
    .isIn([...ISSUE_ENVIRONMENTS, ''])
    .withMessage(`Environment must be one of: ${ISSUE_ENVIRONMENTS.join(', ')}`),
  query('assignee')
    .optional()
    .custom((val) => val === '' || val === 'unassigned' || mongoose.Types.ObjectId.isValid(val))
    .withMessage('Assignee filter must be a valid user ID or "unassigned"'),
  query('reporter')
    .optional()
    .custom((val) => val === '' || mongoose.Types.ObjectId.isValid(val))
    .withMessage('Reporter filter must be a valid user ID'),
  query('sortBy')
    .optional()
    .isIn(ALLOWED_ISSUE_SORT_FIELDS)
    .withMessage(`sortBy must be one of: ${ALLOWED_ISSUE_SORT_FIELDS.join(', ')}`),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be asc or desc'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
];

module.exports = {
  isValidObjectIdOrKey,
  issueIdParamValidator,
  issueIdRefParamValidator,
  createIssueValidator,
  updateIssueValidator,
  assignIssueValidator,
  listIssuesQueryValidator
};
