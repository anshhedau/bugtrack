import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, Users } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { Alert, EmptyState, PageLoader } from '../components/ui/Feedback';
import { fetchUsers, updateUserRole, updateUserStatus } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { isAdmin } from '../utils/permissions';
import { extractApiError, formatRelativeTime } from '../utils/formatters';

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const adminAccess = isAdmin(currentUser);

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 280);
    return () => clearTimeout(timer);
  }, [search]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchUsers({
        search: debouncedSearch,
        role: roleFilter,
        page,
        limit: 15
      });
      setUsers(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load team directory.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (member, nextRole) => {
    setError('');
    setFeedback('');
    setUpdatingId(member._id);
    try {
      await updateUserRole(member._id, nextRole);
      setFeedback(`Updated ${member.name}'s role to ${nextRole}.`);
      await loadUsers();
    } catch (err) {
      setError(extractApiError(err, 'Could not change role.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleStatus = async (member) => {
    setError('');
    setFeedback('');
    setUpdatingId(member._id);
    try {
      await updateUserStatus(member._id, !member.isActive);
      setFeedback(`${member.name} has been ${member.isActive ? 'deactivated' : 'reactivated'}.`);
      await loadUsers();
    } catch (err) {
      setError(extractApiError(err, 'Could not update account status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {!adminAccess && (
        <Alert
          variant="info"
          message="You are viewing the team directory in read-only mode. Only administrators can modify roles or account status."
        />
      )}

      {feedback && <Alert variant="success" message={feedback} />}
      {error && <Alert variant="error" message={error} onRetry={loadUsers} />}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, department, or title..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter team by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="developer">Developer</option>
            <option value="reporter">Reporter</option>
          </select>
          {adminAccess && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin controls
            </span>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        {loading ? (
          <PageLoader label="Loading team members..." />
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No matching team members"
              description="Try adjusting your search or role filter."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-3">Member</th>
                    <th className="hidden px-3 py-3 2xl:table-cell">Department</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-2 py-3 text-center">Assigned</th>
                    <th className="px-2 py-3 text-center">Reported</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Last Login</th>
                    {adminAccess && <th className="px-3 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((member) => {
                    const isSelf = member._id === currentUser?._id;
                    const busy = updatingId === member._id;

                    return (
                      <tr key={member._id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={member.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-900">
                                {member.name}{' '}
                                {isSelf && (
                                  <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-[11px] text-slate-500">{member.email}</p>
                              <p className="truncate text-[10px] text-slate-400 2xl:hidden">
                                {member.department}
                                {member.jobTitle ? ` · ${member.jobTitle}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap px-3 py-3 2xl:table-cell">
                          <p className="text-xs font-medium text-slate-700">{member.department}</p>
                          {member.jobTitle && (
                            <p className="text-[11px] text-slate-400">{member.jobTitle}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          {adminAccess ? (
                            <select
                              aria-label={`Change role for ${member.name}`}
                              disabled={busy}
                              value={member.role}
                              onChange={(e) => handleRoleChange(member, e.target.value)}
                              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none disabled:opacity-60"
                            >
                              <option value="admin">Admin</option>
                              <option value="manager">Manager</option>
                              <option value="developer">Developer</option>
                              <option value="reporter">Reporter</option>
                            </select>
                          ) : (
                            <RoleBadge role={member.role} />
                          )}
                        </td>
                        <td className="whitespace-nowrap px-2 py-3 text-center text-xs font-semibold tabular-nums text-slate-800">
                          {member.openAssignedCount}
                        </td>
                        <td className="whitespace-nowrap px-2 py-3 text-center text-xs tabular-nums text-slate-600">
                          {member.reportedCount}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                              member.isActive
                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                : 'bg-rose-50 text-rose-700 ring-rose-200'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                member.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {member.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">
                          {formatRelativeTime(member.lastLoginAt)}
                        </td>
                        {adminAccess && (
                          <td className="whitespace-nowrap px-3 py-3 text-right">
                            <Button
                              size="sm"
                              variant={member.isActive ? 'secondary' : 'primary'}
                              disabled={busy || isSelf}
                              onClick={() => handleToggleStatus(member)}
                            >
                              {member.isActive ? 'Deactivate' : 'Reactivate'}
                            </Button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
