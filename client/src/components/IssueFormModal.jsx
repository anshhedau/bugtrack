import { useEffect, useState } from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import { Alert } from './ui/Feedback';
import { createIssue, updateIssue } from '../services/issueService';
import { fetchAssignableUsers } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { isPrivileged } from '../utils/permissions';
import { extractApiError, formatDateInput } from '../utils/formatters';

const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700';
const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

const INITIAL_FORM = {
  title: '',
  description: '',
  type: 'bug',
  priority: 'medium',
  severity: '',
  environment: 'production',
  labelsText: '',
  assignee: '',
  dueDate: ''
};

export default function IssueFormModal({ isOpen, onClose, issue = null, onSaved }) {
  const { user } = useAuth();
  const isEditing = Boolean(issue);
  const canPickAnyAssignee = isPrivileged(user);

  const [form, setForm] = useState(INITIAL_FORM);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (issue) {
      setForm({
        title: issue.title || '',
        description: issue.description || '',
        type: issue.type || 'bug',
        priority: issue.priority || 'medium',
        severity: issue.severity || '',
        environment: issue.environment || 'production',
        labelsText: (issue.labels || []).join(', '),
        assignee: issue.assignee?._id || '',
        dueDate: formatDateInput(issue.dueDate)
      });
    } else {
      setForm(INITIAL_FORM);
    }

    if (!issue && (canPickAnyAssignee || user?.role === 'developer')) {
      fetchAssignableUsers()
        .then(setAssignableUsers)
        .catch(() => setAssignableUsers([]));
    }
  }, [isOpen, issue, canPickAnyAssignee, user?.role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const labels = form.labelsText
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      priority: form.priority,
      severity: form.severity || null,
      environment: form.environment,
      labels,
      dueDate: form.dueDate || null
    };

    try {
      let saved;
      if (isEditing) {
        saved = await updateIssue(issue._id, payload);
      } else {
        if (form.assignee) {
          payload.assignee = form.assignee;
        }
        saved = await createIssue(payload);
      }
      onSaved(saved);
    } catch (err) {
      setError(extractApiError(err, 'Unable to save issue.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit ${issue.key}` : 'Create New Issue'}
      subtitle={
        isEditing
          ? 'Update details, classification, and due date.'
          : 'Log a bug, production incident, task, or enhancement.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error" message={error} />}

        <div>
          <label htmlFor="issue-title" className={labelClass}>
            Title *
          </label>
          <input
            id="issue-title"
            type="text"
            required
            minLength={4}
            maxLength={140}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Checkout API returns 502 under peak load"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="issue-description" className={labelClass}>
            Description *
          </label>
          <textarea
            id="issue-description"
            required
            minLength={10}
            maxLength={5000}
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe reproduction steps, expected vs. actual behavior, and impact..."
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="issue-type" className={labelClass}>
              Type
            </label>
            <select
              id="issue-type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className={inputClass}
            >
              <option value="bug">Bug</option>
              <option value="incident">Incident</option>
              <option value="task">Task</option>
              <option value="enhancement">Enhancement</option>
            </select>
          </div>

          <div>
            <label htmlFor="issue-priority" className={labelClass}>
              Priority
            </label>
            <select
              id="issue-priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className={inputClass}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label htmlFor="issue-severity" className={labelClass}>
              Severity (optional)
            </label>
            <select
              id="issue-severity"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className={inputClass}
            >
              <option value="">None</option>
              <option value="sev1">SEV-1 (Critical outage)</option>
              <option value="sev2">SEV-2 (Major degradation)</option>
              <option value="sev3">SEV-3 (Minor issue)</option>
              <option value="sev4">SEV-4 (Cosmetic / low)</option>
            </select>
          </div>

          <div>
            <label htmlFor="issue-env" className={labelClass}>
              Environment
            </label>
            <select
              id="issue-env"
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
              className={inputClass}
            >
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="issue-due" className={labelClass}>
              Due Date (optional)
            </label>
            <input
              id="issue-due"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className={inputClass}
            />
          </div>

          {!isEditing && (canPickAnyAssignee || user?.role === 'developer') && (
            <div>
              <label htmlFor="issue-assignee" className={labelClass}>
                Assignee (optional)
              </label>
              <select
                id="issue-assignee"
                value={form.assignee}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                className={inputClass}
              >
                <option value="">Unassigned</option>
                {canPickAnyAssignee ? (
                  assignableUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </option>
                  ))
                ) : (
                  <option value={user._id}>{user.name} (assign to me)</option>
                )}
              </select>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="issue-labels" className={labelClass}>
            Labels (comma-separated, up to 10)
          </label>
          <input
            id="issue-labels"
            type="text"
            value={form.labelsText}
            onChange={(e) => setForm({ ...form, labelsText: e.target.value })}
            placeholder="e.g., payments, api, outage"
            className={inputClass}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Issue'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
