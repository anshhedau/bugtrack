import { Menu, Plus } from 'lucide-react';
import Button from './ui/Button';

export default function Header({ title, subtitle, onOpenSidebar, onNewIssue, actions }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {actions}
        {onNewIssue && (
          <Button size="sm" onClick={onNewIssue}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Issue</span>
          </Button>
        )}
      </div>
    </header>
  );
}
