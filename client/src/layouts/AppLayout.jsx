import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import IssueFormModal from '../components/IssueFormModal';

const PAGE_META = {
  '/dashboard': {
    title: 'Dashboard',
    subtitle: 'Open bugs, incidents, and team workload'
  },
  '/issues': {
    title: 'Issues & Incidents',
    subtitle: 'Filter, assign, and update tracked issues'
  },
  '/activity': {
    title: 'Activity History',
    subtitle: 'Audit log of recent changes'
  },
  '/team': {
    title: 'Team Management',
    subtitle: 'Members, open workload, and role access'
  },
  '/settings': {
    title: 'Account Settings',
    subtitle: 'Manage your profile and password'
  }
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const meta =
    PAGE_META[location.pathname] ||
    (location.pathname.startsWith('/issues/')
      ? { title: 'Issue Details', subtitle: 'Inspect metadata, discussion, and change timeline' }
      : { title: 'BugTrack', subtitle: 'Issue & Incident Management' });

  const handleCreatedIssue = (issue) => {
    setCreateModalOpen(false);
    navigate(`/issues/${issue.key}`);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewIssue={() => setCreateModalOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      <IssueFormModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSaved={handleCreatedIssue}
      />
    </div>
  );
}
