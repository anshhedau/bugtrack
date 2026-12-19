export const isPrivileged = (user) => Boolean(user && ['admin', 'manager'].includes(user.role));

export const isAdmin = (user) => Boolean(user && user.role === 'admin');

export const canDeleteIssue = (user) => isPrivileged(user);

export const canChangeStatus = (user, issue) => {
  if (!user || !issue) return false;
  if (isPrivileged(user)) return true;
  if (user.role === 'developer') {
    const reporterId = issue.reporter?._id || issue.reporter;
    const assigneeId = issue.assignee?._id || issue.assignee;
    return reporterId === user._id || assigneeId === user._id;
  }
  return false;
};

export const canEditIssue = (user, issue) => {
  if (!user || !issue) return false;
  if (isPrivileged(user)) return true;
  const reporterId = issue.reporter?._id || issue.reporter;
  const assigneeId = issue.assignee?._id || issue.assignee;
  if (user.role === 'developer') {
    return reporterId === user._id || assigneeId === user._id;
  }
  if (user.role === 'reporter') {
    return reporterId === user._id && issue.status === 'open';
  }
  return false;
};

export const canAssignIssue = (user, issue) => {
  if (!user || !issue) return false;
  if (isPrivileged(user)) return true;
  return user.role === 'developer' && !issue.assignee;
};

export const canManageComment = (user, comment) => {
  if (!user || !comment) return false;
  const authorId = comment.author?._id || comment.author;
  return user.role === 'admin' || authorId === user._id;
};
