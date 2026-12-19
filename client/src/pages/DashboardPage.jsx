import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  Bug,
  CheckCircle2,
  Clock,
  Layers,
  UserX
} from 'lucide-react';
import StatCard from '../components/StatCard';
import ActivityTimeline from '../components/ActivityTimeline';
import Avatar from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import { Alert, PageLoader } from '../components/ui/Feedback';
import { fetchAnalyticsSummary } from '../services/analyticsService';
import {
  extractApiError,
  formatShortDate,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS
} from '../utils/formatters';

const STATUS_BAR_COLORS = {
  open: 'bg-sky-500',
  in_progress: 'bg-amber-500',
  in_review: 'bg-violet-500',
  resolved: 'bg-emerald-500',
  closed: 'bg-slate-400'
};

const PRIORITY_BAR_COLORS = {
  critical: 'bg-rose-500',
  high: 'bg-orange-500',
  medium: 'bg-blue-500',
  low: 'bg-slate-400'
};

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAnalyticsSummary();
      setSummary(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) {
    return <PageLoader label="Loading dashboard metrics..." />;
  }

  if (error) {
    return <Alert variant="error" title="Dashboard unavailable" message={error} onRetry={loadSummary} />;
  }

  const { totals, breakdowns, trend, workload, recentActivities } = summary;
  const maxTrend = Math.max(
    1,
    ...trend.map((d) => Math.max(d.created, d.resolved))
  );
  const maxWorkload = Math.max(1, ...workload.map((w) => w.openCount));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Issues"
          value={totals.total}
          helper={`${totals.open} open • ${totals.inProgress} active`}
          icon={Layers}
          tone="indigo"
        />
        <StatCard
          label="Critical Open"
          value={totals.criticalOpen}
          helper="Needs immediate triage"
          icon={AlertOctagon}
          tone="rose"
        />
        <StatCard
          label="Unassigned"
          value={totals.unassigned}
          helper="Awaiting ownership"
          icon={UserX}
          tone="amber"
        />
        <StatCard
          label="Resolved"
          value={totals.resolved}
          helper={
            totals.total > 0
              ? `${Math.round((totals.resolved / totals.total) * 100)}% completion rate`
              : 'No issues yet'
          }
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Avg Resolution"
          value={totals.avgResolutionHours !== null ? `${totals.avgResolutionHours}h` : '—'}
          helper="Across resolved issues"
          icon={Clock}
          tone="sky"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">14-Day Issue Flow</h2>
              <p className="text-xs text-slate-500">Issues created vs. resolved per day (UTC)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />
                Created
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Resolved
              </span>
            </div>
          </div>

          <div className="grid h-48 grid-cols-14 items-end gap-1.5 pt-4" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
            {trend.map((day) => {
              const createdHeight = day.created > 0 ? Math.max(10, Math.round((day.created / maxTrend) * 100)) : 2;
              const resolvedHeight = day.resolved > 0 ? Math.max(10, Math.round((day.resolved / maxTrend) * 100)) : 2;
              return (
                <div
                  key={day.date}
                  className="group flex h-full flex-col items-center justify-end gap-1"
                  title={`${formatShortDate(day.date)}: ${day.created} created, ${day.resolved} resolved`}
                >
                  <div className="flex h-full w-full items-end justify-center gap-0.5">
                    <div
                      className={`w-2 rounded-t transition-all sm:w-2.5 ${
                        day.created > 0 ? 'bg-brand-600 group-hover:bg-brand-700' : 'bg-slate-100'
                      }`}
                      style={{ height: `${createdHeight}%` }}
                    />
                    <div
                      className={`w-2 rounded-t transition-all sm:w-2.5 ${
                        day.resolved > 0 ? 'bg-emerald-500 group-hover:bg-emerald-600' : 'bg-slate-100'
                      }`}
                      style={{ height: `${resolvedHeight}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>{formatShortDate(trend[0]?.date)}</span>
            <span>{formatShortDate(trend[Math.floor(trend.length / 2)]?.date)}</span>
            <span>{formatShortDate(trend[trend.length - 1]?.date)}</span>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">By Status</h2>
            <Link to="/issues" className="text-xs font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3.5">
            {breakdowns.status.map(({ key, count }) => {
              const pct = totals.total > 0 ? Math.round((count / totals.total) * 100) : 0;
              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <Link
                      to={`/issues?status=${key}`}
                      className="font-medium text-slate-700 hover:text-brand-600"
                    >
                      {STATUS_LABELS[key] || key}
                    </Link>
                    <span className="font-semibold text-slate-900">
                      {count} <span className="font-normal text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${STATUS_BAR_COLORS[key] || 'bg-slate-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2.5 text-xs font-semibold text-slate-700">By Type</p>
            <div className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
              {breakdowns.type.map(({ key, count }) => (
                <Link
                  key={key}
                  to={`/issues?type=${key}`}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-2 text-xs transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-700">
                    <Bug className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate">{TYPE_LABELS[key] || key}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-900">{count}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Priority Distribution</h2>
          <div className="space-y-3.5">
            {[...breakdowns.priority].reverse().map(({ key, count }) => {
              const pct = totals.total > 0 ? Math.round((count / totals.total) * 100) : 0;
              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <Link
                      to={`/issues?priority=${key}`}
                      className="font-medium text-slate-700 hover:text-brand-600"
                    >
                      {PRIORITY_LABELS[key] || key}
                    </Link>
                    <span className="font-semibold text-slate-900">{count}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${PRIORITY_BAR_COLORS[key] || 'bg-slate-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Active Workload</h2>
            <Link to="/team" className="text-xs font-medium text-brand-600 hover:underline">
              Team
            </Link>
          </div>
          {workload.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No active assigned issues right now.
            </p>
          ) : (
            <ul className="space-y-3.5">
              {workload.map((member) => (
                <li key={member.userId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar name={member.name} size="xs" />
                      <span className="truncate text-xs font-medium text-slate-800">
                        {member.name}
                      </span>
                      <RoleBadge role={member.role} />
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-slate-700">
                      {member.openCount} open
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${Math.round((member.openCount / maxWorkload) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
            <Link
              to="/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
            >
              All activity
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <ActivityTimeline activities={recentActivities} showIssueLink />
        </section>
      </div>
    </div>
  );
}
