import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  History,
  Pencil,
  Server,
  Trash2,
  UserPlus
} from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import {
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
  TypeBadge
} from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Alert, PageLoader } from '../components/ui/Feedback';
import IssueFormModal from '../components/IssueFormModal';
import CommentSection from '../components/CommentSection';
import ActivityTimeline from '../components/ActivityTimeline';
import {
  assignIssue,
  deleteIssue,
  fetchIssueById,
  updateIssue
} from '../services/issueService';
import { fetchComments } from '../services/commentService';
import { fetchIssueActivities } from '../services/activityService';
import { fetchAssignableUsers } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import {
  canAssignIssue,
  canChangeStatus,
  canDeleteIssue,
  canEditIssue,
  isPrivileged
} from '../utils/permissions';
import {
  ENVIRONMENT_LABELS,
  extractApiError,
  formatDateTime
} from '../utils/formatters';

export default function IssueDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingMeta, setUpdatingMeta] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [issueData, commentsRes, activitiesRes] = await Promise.all([
        fetchIssueById(id),
        fetchComments(id),
        fetchIssueActivities(id)
      ]);
      setIssue(issueData);
      setComments(commentsRes.data);
      setActivities(activitiesRes.data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load issue details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  const refreshDiscussion = useCallback(async () => {
    const [issueData, commentsRes, activitiesRes] = await Promise.all([
      fetchIssueById(id),
      fetchComments(id),
      fetchIssueActivities(id)
    ]);
    setIssue(issueData);
    setComments(commentsRes.data);
    setActivities(activitiesRes.data);
  }, [id]);

  useEffect(() => {
    loadAll();
    fetchAssignableUsers()
      .then(setAssignableUsers)
      .catch(() => setAssignableUsers([]));
  }, [loadAll]);

  const handleQuickUpdate = async (patch) => {
    setActionError('');
    setUpdatingMeta(true);
    try {
      const updated = await updateIssue(issue._id, patch);
      setIssue(updated);
      const activitiesRes = await fetchIssueActivities(issue._id);
      setActivities(activitiesRes.data);
    } catch (err) {
      setActionError(extractApiError(err, 'Could not update issue.'));
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleAssign = async (assigneeId) => {
    setActionError('');
    setUpdatingMeta(true);
    try {
      const updated = await assignIssue(issue._id, assigneeId || null);
      setIssue(updated);
      const activitiesRes = await fetchIssueActivities(issue._id);
      setActivities(activitiesRes.data);
    } catch (err) {
      setActionError(extractApiError(err, 'Could not update assignee.'));
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      await deleteIssue(issue._id);
      navigate('/issues', { replace: true });
    } catch (err) {
      setActionError(extractApiError(err, 'Could not delete issue.'));
      setDeleteConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading issue details..." />;
  }

  if (error || !issue) {
    return (
      <div className="space-y-4">
        <Link
          to="/issues"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Issues
        </Link>
        <Alert variant="error" title="Issue not available" message={error || 'Issue not found.'} onRetry={loadAll} />
      </div>
    );
  }

  const editable = canEditIssue(user, issue);
  const statusEditable = canChangeStatus(user, issue);
  const assignable = canAssignIssue(user, issue);
  const deletable = canDeleteIssue(user);
  const privileged = isPrivileged(user);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/issues"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Issues
        </Link>

        <div className="flex items-center gap-2">
          {editable && (
            <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
          )}
          {deletable && (
            <Button size="sm" variant="danger" onClick={() => setDeleteConfirmOpen(true)}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {actionError && <Alert variant="error" message={actionError} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                {issue.key}
              </span>
              <TypeBadge type={issue.type} />
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
              <SeverityBadge severity={issue.severity} />
            </div>

            <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
              {issue.title}
            </h1>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {issue.description}
              </p>
            </div>

            {issue.labels?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
                {issue.labels.map((tag) => (
                  <Link
                    key={tag}
                    to={`/issues?search=${encodeURIComponent(tag)}`}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </article>

          <CommentSection
            issueId={issue._id}
            comments={comments}
            onChanged={refreshDiscussion}
          />
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Details
            </h2>

            <dl className="space-y-4 text-sm">
              <div>
                <dt className="mb-1 text-xs font-medium text-slate-500">Status</dt>
                <dd>
                  {statusEditable ? (
                    <select
                      aria-label="Update issue status"
                      disabled={updatingMeta}
                      value={issue.status}
                      onChange={(e) => handleQuickUpdate({ status: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-60"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="in_review">In Review</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  ) : (
                    <StatusBadge status={issue.status} />
                  )}
                </dd>
              </div>

              <div>
                <dt className="mb-1 text-xs font-medium text-slate-500">Priority</dt>
                <dd>
                  {editable ? (
                    <select
                      aria-label="Update issue priority"
                      disabled={updatingMeta}
                      value={issue.priority}
                      onChange={(e) => handleQuickUpdate({ priority: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-60"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  ) : (
                    <PriorityBadge priority={issue.priority} />
                  )}
                </dd>
              </div>

              <div>
                <dt className="mb-1 text-xs font-medium text-slate-500">Assignee</dt>
                <dd>
                  {privileged ? (
                    <select
                      aria-label="Assign issue"
                      disabled={updatingMeta}
                      value={issue.assignee?._id || ''}
                      onChange={(e) => handleAssign(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-60"
                    >
                      <option value="">Unassigned</option>
                      {assignableUsers.map((member) => (
                        <option key={member._id} value={member._id}>
                          {member.name} ({member.role})
                        </option>
                      ))}
                    </select>
                  ) : issue.assignee ? (
                    <div className="flex items-center gap-2">
                      <Avatar name={issue.assignee.name} size="xs" />
                      <span className="text-xs font-medium text-slate-800">
                        {issue.assignee.name}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs italic text-slate-400">Unassigned</span>
                      {assignable && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={updatingMeta}
                          onClick={() => handleAssign(user._id)}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Assign to me
                        </Button>
                      )}
                    </div>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <dt className="text-xs font-medium text-slate-500">Reporter</dt>
                <dd className="flex items-center gap-2">
                  <Avatar name={issue.reporter?.name} size="xs" />
                  <span className="text-xs font-medium text-slate-800">
                    {issue.reporter?.name}
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Server className="h-3.5 w-3.5" />
                  Environment
                </dt>
                <dd className="text-xs font-medium text-slate-800">
                  {ENVIRONMENT_LABELS[issue.environment] || issue.environment}
                </dd>
              </div>

              {issue.dueDate && (
                <div className="flex items-center justify-between">
                  <dt className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Due date
                  </dt>
                  <dd className="text-xs font-medium text-slate-800">
                    {new Date(issue.dueDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </dd>
                </div>
              )}

              <div className="space-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Created {formatDateTime(issue.createdAt)}
                </p>
                {issue.resolvedAt && (
                  <p className="flex items-center gap-1.5 text-emerald-700">
                    <Clock className="h-3.5 w-3.5" />
                    Resolved {formatDateTime(issue.resolvedAt)}
                  </p>
                )}
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Activity Timeline
              </h2>
            </div>
            <ActivityTimeline activities={activities} />
          </section>
        </div>
      </div>

      <IssueFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        issue={issue}
        onSaved={async () => {
          setEditOpen(false);
          await refreshDiscussion();
        }}
      />

      <Modal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title={`Delete ${issue.key}?`}
        subtitle="This action permanently removes the issue along with its comments and history."
        size="sm"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <span className="font-semibold">{issue.title}</span>?
          This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => setDeleteConfirmOpen(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>
            Delete Permanently
          </Button>
        </div>
      </Modal>
    </div>
  );
}
