const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  DEVELOPER: 'developer',
  REPORTER: 'reporter'
};

const ROLE_LIST = Object.values(ROLES);

const ISSUE_TYPES = ['bug', 'incident', 'task', 'enhancement'];
const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'critical'];
const ISSUE_STATUSES = ['open', 'in_progress', 'in_review', 'resolved', 'closed'];
const RESOLVED_STATUSES = ['resolved', 'closed'];
const ISSUE_SEVERITIES = ['sev1', 'sev2', 'sev3', 'sev4'];
const ISSUE_ENVIRONMENTS = ['production', 'staging', 'development', 'other'];

const ACTIVITY_ACTIONS = [
  'issue_created',
  'issue_updated',
  'status_changed',
  'priority_changed',
  'issue_assigned',
  'issue_deleted',
  'comment_added',
  'comment_updated',
  'comment_deleted',
  'user_registered',
  'user_role_changed',
  'user_status_changed'
];

const ALLOWED_ISSUE_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'priority',
  'status',
  'dueDate',
  'title',
  'key',
  'commentCount'
];

module.exports = {
  ROLES,
  ROLE_LIST,
  ISSUE_TYPES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  RESOLVED_STATUSES,
  ISSUE_SEVERITIES,
  ISSUE_ENVIRONMENTS,
  ACTIVITY_ACTIONS,
  ALLOWED_ISSUE_SORT_FIELDS
};
