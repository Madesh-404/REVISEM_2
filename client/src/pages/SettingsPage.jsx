import { useState } from 'react';
import { Save } from 'lucide-react';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';

const SettingsPage = () => {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [capacity, setCapacity] = useState(
    String(user?.default_daily_capacity_minutes ?? 120)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      await updateProfile({
        name,
        defaultDailyCapacityMinutes: Number(capacity),
      });
      setSuccess('Settings saved to your account.');
    } catch (err) {
      setError(err.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '640px' }}>
      <header className="page-header">
        <div>
          <h1 className="page-title">User Settings</h1>
          <p className="page-subtitle">
            Manage your profile and default daily revision capacity.
          </p>
        </div>
      </header>

      <ErrorBanner message={error} onDismiss={() => setError('')} />
      <ErrorBanner message={success} tone="success" onDismiss={() => setSuccess('')} />

      <section className="card">
        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="settings-email">
              Email address
            </label>
            <input
              id="settings-email"
              type="email"
              className="form-input"
              value={user?.email || ''}
              disabled
            />
            <span className="form-hint">Email is tied to your login credentials.</span>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="settings-name">
              Display name
            </label>
            <input
              id="settings-name"
              type="text"
              className="form-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="settings-capacity">
              Default daily study capacity (minutes)
            </label>
            <input
              id="settings-capacity"
              type="number"
              className="form-input"
              min={15}
              max={720}
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
              required
            />
            <span className="form-hint">
              New study plans default to this capacity unless overridden per plan.
            </span>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Saving...' : 'Save settings'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default SettingsPage;
