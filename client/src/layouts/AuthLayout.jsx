import { Bug, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { Outlet } from 'react-router-dom';

const HIGHLIGHTS = [
  { icon: Zap, text: 'Sequential BT issue keys, priority sorting, and environment tags' },
  { icon: ShieldCheck, text: 'Role-based permissions for Admins, Managers, Developers, and Reporters' },
  { icon: CheckCircle2, text: 'Comments, full change history, and live workload metrics' }
];

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-12">
      <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-lg shadow-brand-600/30">
            <Bug className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">BugTrack</p>
            <p className="text-xs text-slate-400">Software Issue &amp; Incident Management</p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Keep bugs, outages, and fixes in one place.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Track reports from triage through resolution with clear ownership, team comments,
            and an audit trail of every change.
          </p>
          <ul className="space-y-3 pt-2">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-slate-200">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">BugTrack v1.0</p>
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Bug className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-slate-900">BugTrack</span>
        </div>

        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
