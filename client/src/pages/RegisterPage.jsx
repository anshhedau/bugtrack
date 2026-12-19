import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../components/ui/Button';
import { Alert } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../utils/formatters';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Engineering',
    jobTitle: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        department: form.department.trim() || 'Engineering',
        jobTitle: form.jobTitle.trim()
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Unable to create your account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your account</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          New accounts start with the <span className="font-semibold text-slate-700">Reporter</span>{' '}
          role. Administrators can update permissions anytime.
        </p>
      </div>

      {error && <Alert variant="error" message={error} className="mb-4" />}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Full name *
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Priya Nair"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Work email *
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="priya@company.com"
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-dept" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Department
            </label>
            <input
              id="reg-dept"
              type="text"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="Engineering"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="reg-title" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Job title
            </label>
            <input
              id="reg-title"
              type="text"
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              placeholder="Software Engineer"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Password *
          </label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Min 8 chars, upper, lower & number"
            className={inputClass}
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Must include at least one uppercase letter, lowercase letter, and number.
          </p>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Create Account
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
