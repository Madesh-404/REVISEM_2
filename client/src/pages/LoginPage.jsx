import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const destination = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-header">
          <Link to="/" className="brand-link" style={{ padding: 0, width: 'fit-content' }}>
            <span className="brand-mark" aria-hidden="true">
              <BookOpenCheck size={18} />
            </span>
            <span className="brand-name">REVISEM</span>
          </Link>
          <h1 id="login-title" className="auth-title">
            Welcome back
          </h1>
          <p className="auth-subtitle">Sign in to access your study plans and revisions.</p>
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="auth-footer-text">
          New to REVISEM?{' '}
          <Link to="/register" className="auth-footer-link">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
};

export default LoginPage;
