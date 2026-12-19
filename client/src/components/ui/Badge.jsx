import {
  PRIORITY_LABELS,
  ROLE_LABELS,
  SEVERITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS
} from '../../utils/formatters';

const STATUS_STYLES = {
  open: 'bg-sky-50 text-sky-700 ring-sky-200',
  in_progress: 'bg-amber-50 text-amber-700 ring-amber-200',
  in_review: 'bg-violet-50 text-violet-700 ring-violet-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200'
};

const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-600 ring-slate-200',
  medium: 'bg-blue-50 text-blue-700 ring-blue-200',
  high: 'bg-orange-50 text-orange-700 ring-orange-200',
  critical: 'bg-rose-50 text-rose-700 ring-rose-200'
};

const TYPE_STYLES = {
  bug: 'bg-rose-50/70 text-rose-700 ring-rose-200/80',
  incident: 'bg-amber-50 text-amber-800 ring-amber-300/80',
  task: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
  enhancement: 'bg-teal-50 text-teal-700 ring-teal-200/80'
};

const ROLE_STYLES = {
  admin: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  manager: 'bg-purple-50 text-purple-700 ring-purple-200',
  developer: 'bg-sky-50 text-sky-700 ring-sky-200',
  reporter: 'bg-slate-100 text-slate-600 ring-slate-200'
};

const PRIORITY_DOTS = {
  low: 'bg-slate-400',
  medium: 'bg-blue-500',
  high: 'bg-orange-500',
  critical: 'bg-rose-500'
};

const pillBase =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset';

export function StatusBadge({ status }) {
  return (
    <span className={`${pillBase} ${STATUS_STYLES[status] || STATUS_STYLES.open}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`${pillBase} ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOTS[priority] || 'bg-slate-400'}`} />
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}

export function TypeBadge({ type }) {
  return (
    <span className={`${pillBase} ${TYPE_STYLES[type] || TYPE_STYLES.bug}`}>
      {TYPE_LABELS[type] || type}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  if (!severity) return null;
  const isSev1 = severity === 'sev1';
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        isSev1 ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'
      }`}
    >
      {SEVERITY_LABELS[severity] || severity}
    </span>
  );
}

export function RoleBadge({ role }) {
  return (
    <span className={`${pillBase} ${ROLE_STYLES[role] || ROLE_STYLES.reporter}`}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}
