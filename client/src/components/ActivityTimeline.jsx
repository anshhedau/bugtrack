import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Edit3,
  MessageSquare,
  PlusCircle,
  Shield,
  Trash2,
  UserCheck,
  UserPlus
} from 'lucide-react';
import { ACTION_LABELS, formatDateTime, formatRelativeTime } from '../utils/formatters';

const ACTION_META = {
  issue_created: { icon: PlusCircle, tone: 'bg-sky-50 text-sky-600' },
  issue_updated: { icon: Edit3, tone: 'bg-slate-100 text-slate-600' },
  status_changed: { icon: ArrowRightLeft, tone: 'bg-amber-50 text-amber-600' },
  priority_changed: { icon: AlertTriangle, tone: 'bg-orange-50 text-orange-600' },
  issue_assigned: { icon: UserCheck, tone: 'bg-indigo-50 text-indigo-600' },
  issue_deleted: { icon: Trash2, tone: 'bg-rose-50 text-rose-600' },
  comment_added: { icon: MessageSquare, tone: 'bg-teal-50 text-teal-600' },
  comment_updated: { icon: Edit3, tone: 'bg-slate-100 text-slate-600' },
  comment_deleted: { icon: Trash2, tone: 'bg-rose-50 text-rose-600' },
  user_registered: { icon: UserPlus, tone: 'bg-emerald-50 text-emerald-600' },
  user_role_changed: { icon: Shield, tone: 'bg-purple-50 text-purple-600' },
  user_status_changed: { icon: CheckCircle2, tone: 'bg-slate-100 text-slate-600' }
};

export default function ActivityTimeline({ activities = [], showIssueLink = false }) {
  if (activities.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-slate-500">
        No activity recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4">
      {activities.map((item, idx) => {
        const meta = ACTION_META[item.action] || {
          icon: Edit3,
          tone: 'bg-slate-100 text-slate-600'
        };
        const Icon = meta.icon;
        const isLast = idx === activities.length - 1;

        return (
          <li key={item._id} className="relative flex gap-3">
            {!isLast && (
              <span
                className="absolute left-3.5 top-8 h-[calc(100%-0.5rem)] w-px bg-slate-200"
                aria-hidden="true"
              />
            )}
            <div
              className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${meta.tone}`}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-xs leading-relaxed text-slate-700">{item.summary}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-500">
                  {ACTION_LABELS[item.action] || item.action}
                </span>
                {showIssueLink && item.issue?.key && (
                  <Link
                    to={`/issues/${item.issue.key}`}
                    className="font-mono font-semibold text-brand-600 hover:underline"
                  >
                    {item.issue.key}
                  </Link>
                )}
                <span title={formatDateTime(item.createdAt)}>
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
