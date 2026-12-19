import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import Avatar from './ui/Avatar';
import { PriorityBadge, SeverityBadge, StatusBadge, TypeBadge } from './ui/Badge';
import { formatRelativeTime } from '../utils/formatters';

export default function IssueTable({ issues }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-auto divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="w-[72px] px-3 py-3">Key</th>
            <th className="px-3 py-3">Issue</th>
            <th className="px-3 py-3">Priority</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Assignee</th>
            <th className="w-[52px] px-2 py-3 text-center" title="Comments">
              <MessageSquare className="mx-auto h-3.5 w-3.5" />
            </th>
            <th className="w-[82px] px-3 py-3 text-right">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {issues.map((issue) => (
            <tr
              key={issue._id}
              className="group transition-colors hover:bg-slate-50/90"
            >
              <td className="whitespace-nowrap px-3 py-3 align-top">
                <Link
                  to={`/issues/${issue.key}`}
                  className="font-mono text-xs font-semibold text-brand-600 hover:text-brand-800 hover:underline"
                >
                  {issue.key}
                </Link>
              </td>
              <td className="min-w-[220px] max-w-[360px] px-3 py-3">
                <div className="flex items-start gap-2">
                  <Link
                    to={`/issues/${issue.key}`}
                    className="line-clamp-2 text-[13px] font-medium leading-snug text-slate-900 group-hover:text-brand-700"
                  >
                    {issue.title}
                  </Link>
                  <SeverityBadge severity={issue.severity} />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <TypeBadge type={issue.type} />
                  {issue.labels?.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                    >
                      #{tag}
                    </span>
                  ))}
                  {issue.labels?.length > 2 && (
                    <span className="text-[10px] text-slate-400">
                      +{issue.labels.length - 2}
                    </span>
                  )}
                </div>
              </td>
              <td className="whitespace-nowrap px-3 py-3">
                <PriorityBadge priority={issue.priority} />
              </td>
              <td className="whitespace-nowrap px-3 py-3">
                <StatusBadge status={issue.status} />
              </td>
              <td className="whitespace-nowrap px-3 py-3">
                {issue.assignee ? (
                  <div className="flex items-center gap-2">
                    <Avatar name={issue.assignee.name} size="xs" />
                    <span className="max-w-[110px] truncate text-xs font-medium text-slate-700">
                      {issue.assignee.name}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs italic text-slate-400">Unassigned</span>
                )}
              </td>
              <td className="whitespace-nowrap px-2 py-3 text-center">
                <span className="inline-flex items-center gap-1 text-xs tabular-nums text-slate-500">
                  {issue.commentCount || 0}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right text-xs text-slate-500">
                {formatRelativeTime(issue.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
