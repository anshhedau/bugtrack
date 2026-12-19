export const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  in_review: 'In Review',
  resolved: 'Resolved',
  closed: 'Closed'
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical'
};

export const TYPE_LABELS = {
  bug: 'Bug',
  incident: 'Incident',
  task: 'Task',
  enhancement: 'Enhancement'
};

export const SEVERITY_LABELS = {
  sev1: 'SEV-1',
  sev2: 'SEV-2',
  sev3: 'SEV-3',
  sev4: 'SEV-4'
};

export const ENVIRONMENT_LABELS = {
  production: 'Production',
  staging: 'Staging',
  development: 'Development',
  other: 'Other'
};

export const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  developer: 'Developer',
  reporter: 'Reporter'
};

export const ACTION_LABELS = {
  issue_created: 'Created',
  issue_updated: 'Updated',
  status_changed: 'Status',
  priority_changed: 'Priority',
  issue_assigned: 'Assigned',
  issue_deleted: 'Deleted',
  comment_added: 'Comment',
  comment_updated: 'Edited',
  comment_deleted: 'Removed',
  user_registered: 'Joined',
  user_role_changed: 'Role',
  user_status_changed: 'Access'
};

export function formatRelativeTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) return 'just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function formatDateInput(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toISOString().slice(0, 10);
}

export function formatShortDate(dateString) {
  if (!dateString) return '';
  const date = new Date(`${dateString}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'BT';
}

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  const apiError = err?.response?.data?.error;
  if (apiError?.details && Array.isArray(apiError.details) && apiError.details.length > 0) {
    return apiError.details.map((d) => d.message).join(' • ');
  }
  return apiError?.message || err?.message || fallback;
}
