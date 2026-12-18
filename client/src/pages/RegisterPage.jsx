import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    defaultDailyCapacityMinutes: '120',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        defaultDailyCapacityMinutes: Number(form.defaultDailyCapacityMinutes),
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="register-title">
        <div className="auth-header">
          <Link to="/" className="brand-link" style={{ padding: 0, width: 'fit-content' }}>
            <span className="brand-mark" aria-hidden="true">
              <BookOpenCheck size={18} />
            </span>
            <span className="brand-name">REVISEM</span>
          </Link>
          <h1 id="register-title" className="auth-title">
            Create your account
          </h1>
          <p className="auth-subtitle">Start organizing study plans and smart revisions.</p>
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="register-name">
              Full name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              className="form-input"
              placeholder="Alex Rivera"
              value={form.name}
              onChange={handleChange}
              minLength={2}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="register-email">
              Email address
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label" htmlFor="register-password">
                Password
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                className="form-input"
                placeholder="Min 8 characters"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="register-confirm-password">
                Confirm password
              </label>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type="password"
                className="form-input"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={handleChange}
                minLength={8}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="register-capacity">
              Default daily study capacity (minutes)
            </label>
            <input
              id="register-capacity"
              name="defaultDailyCapacityMinutes"
              type="number"
              className="form-input"
              min={15}
              max={720}
              value={form.defaultDailyCapacityMinutes}
              onChange={handleChange}
              required
            />
            <span className="form-hint">Between 15 and 720 minutes per day.</span>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer-text">
          Already have an account?{' '}
          <Link to="/login" className="auth-footer-link">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
};

export default RegisterPage;
