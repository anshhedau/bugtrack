const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCell(raw) {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const safe = FORMULA_PREFIX.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportIssuesToCsv(issues, filename = 'bugtrack-issues.csv') {
  const headers = [
    'Key',
    'Title',
    'Type',
    'Priority',
    'Status',
    'Severity',
    'Environment',
    'Reporter',
    'Assignee',
    'Labels',
    'Comments',
    'Due Date (UTC)',
    'Created At (UTC)',
    'Resolved At (UTC)'
  ];

  const rows = issues.map((issue) => [
    issue.key,
    issue.title,
    issue.type,
    issue.priority,
    issue.status,
    issue.severity || '',
    issue.environment || '',
    issue.reporter?.name || '',
    issue.assignee?.name || 'Unassigned',
    (issue.labels || []).join('; '),
    issue.commentCount || 0,
    issue.dueDate ? new Date(issue.dueDate).toISOString() : '',
    issue.createdAt ? new Date(issue.createdAt).toISOString() : '',
    issue.resolvedAt ? new Date(issue.resolvedAt).toISOString() : ''
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
