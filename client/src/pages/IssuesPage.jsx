import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bug, Download, Plus } from 'lucide-react';
import IssueFilters from '../components/IssueFilters';
import IssueTable from '../components/IssueTable';
import IssueFormModal from '../components/IssueFormModal';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { Alert, EmptyState, PageLoader } from '../components/ui/Feedback';
import { fetchIssues } from '../services/issueService';
import { fetchAssignableUsers } from '../services/userService';
import { extractApiError } from '../utils/formatters';
import { exportIssuesToCsv } from '../utils/exportCsv';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  priority: '',
  type: '',
  environment: '',
  assignee: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  limit: 10
};

export default function IssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    type: searchParams.get('type') || '',
    assignee: searchParams.get('assignee') || ''
  }));
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 280);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    fetchAssignableUsers()
      .then(setAssignableUsers)
      .catch(() => setAssignableUsers([]));
  }, []);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchIssues({
        ...filters,
        search: debouncedSearch
      });
      setIssues(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load issues.'));
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedSearch]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch, page: 1 };
      const params = {};
      if (next.search) params.search = next.search;
      if (next.status) params.status = next.status;
      if (next.priority) params.priority = next.priority;
      if (next.type) params.type = next.type;
      if (next.assignee) params.assignee = next.assignee;
      setSearchParams(params, { replace: true });
      return next;
    });
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
    setSearchParams({}, { replace: true });
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError('');
    try {
      const result = await fetchIssues({
        ...filters,
        search: debouncedSearch,
        page: 1,
        limit: 100
      });
      const dateStamp = new Date().toISOString().slice(0, 10);
      exportIssuesToCsv(result.data, `bugtrack-issues-${dateStamp}.csv`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to export issues.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {pagination ? `${pagination.total} total matching records` : 'Querying repository...'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={exporting}
            disabled={!pagination || pagination.total === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Report Issue
          </Button>
        </div>
      </div>

      <IssueFilters
        filters={filters}
        assignableUsers={assignableUsers}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {error && <Alert variant="error" message={error} onRetry={loadIssues} />}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        {loading ? (
          <PageLoader label="Loading issues..." />
        ) : issues.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Bug}
              title="No issues found"
              description="Try clearing your search or filter criteria, or log a new bug or incident."
              action={
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={handleReset}>
                    Reset filters
                  </Button>
                  <Button size="sm" onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    New Issue
                  </Button>
                </div>
              }
            />
          </div>
        ) : (
          <>
            <IssueTable issues={issues} />
            <Pagination
              pagination={pagination}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          </>
        )}
      </div>

      <IssueFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={() => {
          setCreateOpen(false);
          loadIssues();
        }}
      />
    </div>
  );
}
