import { useCallback, useEffect, useState } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import ActivityTimeline from '../components/ActivityTimeline';
import Pagination from '../components/ui/Pagination';
import { Alert, EmptyState, PageLoader } from '../components/ui/Feedback';
import { fetchActivities } from '../services/activityService';
import { ACTION_LABELS, extractApiError } from '../utils/formatters';

export default function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchActivities({ action: actionFilter, page, limit: 20 });
      setActivities(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load activity history.'));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, page]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-card">
        <p className="text-xs font-medium text-slate-500">
          {pagination ? `${pagination.total} recorded audit events` : 'Loading audit log...'}
        </p>

        <select
          aria-label="Filter activity by action"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        >
          <option value="">All event types</option>
          {Object.entries(ACTION_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label} ({key.replace(/_/g, ' ')})
            </option>
          ))}
        </select>
      </div>

      {error && <Alert variant="error" message={error} onRetry={loadActivities} />}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        {loading ? (
          <PageLoader label="Loading activity timeline..." />
        ) : activities.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ActivityIcon}
              title="No matching activity"
              description="Try selecting a different event filter."
            />
          </div>
        ) : (
          <>
            <div className="p-6">
              <ActivityTimeline activities={activities} showIssueLink />
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
