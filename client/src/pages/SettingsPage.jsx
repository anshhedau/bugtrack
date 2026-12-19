import { useEffect, useState } from 'react';
import { KeyRound, Save, UserCircle2 } from 'lucide-react';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { changePasswordRequest, updateProfileRequest } from '../services/authService';
import { extractApiError, formatDateTime } from '../utils/formatters';

const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700';
const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();

  const [profile, setProfile] = useState({
    name: '',
    department: '',
    jobTitle: ''
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        department: user.department || '',
        jobTitle: user.jobTitle || ''
      });
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setProfileSaving(true);
    try {
      await updateProfileRequest({
        name: profile.name.trim(),
        department: profile.department.trim(),
        jobTitle: profile.jobTitle.trim()
      });
      await refreshUser();
      setProfileSuccess('Profile updated.');
    } catch (err) {
      setProfileError(extractApiError(err, 'Could not update profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await changePasswordRequest({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordSuccess('Password changed successfully.');
    } catch (err) {
      setPasswordError(extractApiError(err, 'Could not update password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <UserCircle2 className="h-5 w-5 text-slate-500" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Profile Details</h2>
              <p className="text-xs text-slate-500">Update how your name and team appear across issues.</p>
            </div>
          </div>

          {profileError && <Alert variant="error" message={profileError} className="mb-4" />}
          {profileSuccess && <Alert variant="success" message={profileSuccess} className="mb-4" />}

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label htmlFor="settings-name" className={labelClass}>
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="settings-email" className={labelClass}>
                Email address
              </label>
              <input
                id="settings-email"
                type="email"
                disabled
                value={user?.email || ''}
                className={`${inputClass} cursor-not-allowed bg-slate-50 text-slate-500`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-dept" className={labelClass}>
                  Department
                </label>
                <input
                  id="settings-dept"
                  type="text"
                  maxLength={60}
                  value={profile.department}
                  onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settings-title" className={labelClass}>
                  Job title
                </label>
                <input
                  id="settings-title"
                  type="text"
                  maxLength={80}
                  value={profile.jobTitle}
                  onChange={(e) => setProfile({ ...profile, jobTitle: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" size="sm" loading={profileSaving}>
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <KeyRound className="h-5 w-5 text-slate-500" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Change Password</h2>
              <p className="text-xs text-slate-500">
                Use at least 8 characters with uppercase, lowercase, and a number.
              </p>
            </div>
          </div>

          {passwordError && <Alert variant="error" message={passwordError} className="mb-4" />}
          {passwordSuccess && <Alert variant="success" message={passwordSuccess} className="mb-4" />}

          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div>
              <label htmlFor="settings-current-pw" className={labelClass}>
                Current password
              </label>
              <input
                id="settings-current-pw"
                type="password"
                required
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-new-pw" className={labelClass}>
                  New password
                </label>
                <input
                  id="settings-new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="settings-confirm-pw" className={labelClass}>
                  Confirm new password
                </label>
                <input
                  id="settings-confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" size="sm" loading={passwordSaving}>
                Update Password
              </Button>
            </div>
          </form>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Role</dt>
              <dd>
                <RoleBadge role={user?.role} />
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Status</dt>
              <dd className="font-medium text-emerald-700">
                {user?.isActive ? 'Active' : 'Inactive'}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Member since</dt>
              <dd className="font-medium text-slate-700">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Last login</dt>
              <dd className="font-medium text-slate-700">{formatDateTime(user?.lastLoginAt)}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  );
}
