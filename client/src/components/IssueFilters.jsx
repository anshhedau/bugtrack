import { Search, X } from 'lucide-react';
import Button from './ui/Button';

const selectClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

export default function IssueFilters({ filters, assignableUsers = [], onChange, onReset }) {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.priority ||
      filters.type ||
      filters.environment ||
      filters.assignee
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
        <div className="relative md:col-span-2 xl:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search key, title, description, or label..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value })}
          className={selectClass}
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => onChange({ priority: e.target.value })}
          className={selectClass}
        >
          <option value="">All priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Filter by type"
          value={filters.type}
          onChange={(e) => onChange({ type: e.target.value })}
          className={selectClass}
        >
          <option value="">All types</option>
          <option value="bug">Bug</option>
          <option value="incident">Incident</option>
          <option value="task">Task</option>
          <option value="enhancement">Enhancement</option>
        </select>

        <select
          aria-label="Filter by assignee"
          value={filters.assignee}
          onChange={(e) => onChange({ assignee: e.target.value })}
          className={selectClass}
        >
          <option value="">All assignees</option>
          <option value="unassigned">Unassigned</option>
          {assignableUsers.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort issues"
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':');
            onChange({ sortBy, sortOrder });
          }}
          className={selectClass}
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="priority:desc">Highest priority</option>
          <option value="priority:asc">Lowest priority</option>
          <option value="updatedAt:desc">Recently updated</option>
          <option value="commentCount:desc">Most discussed</option>
        </select>
      </div>

      {hasActiveFilters && (
        <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-3">
          <Button size="sm" variant="ghost" onClick={onReset}>
            <X className="h-3.5 w-3.5" />
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
