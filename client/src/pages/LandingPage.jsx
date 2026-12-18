import { ArrowRight, BookOpenCheck, BrainCircuit, CalendarCheck2, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  {
    icon: Layers,
    title: 'Structured Study Plans',
    description:
      'Break big exams or technical goals into study plans, subjects, and atomic topics with difficulty and priority.',
  },
  {
    icon: CalendarCheck2,
    title: 'Capacity-Aware Scheduling',
    description:
      'Set your realistic daily study minutes so your revision workload stays sustainable without hidden burnout.',
  },
  {
    icon: BrainCircuit,
    title: 'Adaptive Recall Intervals',
    description:
      'Rate how well you recalled a topic so weak concepts return sooner while mastered material spaces out.',
  },
];

const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="landing-shell">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="brand-link" style={{ padding: 0 }}>
            <span className="brand-mark" aria-hidden="true">
              <BookOpenCheck size={18} />
            </span>
            <span className="brand-name">REVISEM</span>
          </Link>

          <div className="landing-nav-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Go to Dashboard
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="hero-section">
          <span className="badge badge-primary">Smart Revision Planner</span>
          <h1 className="hero-title">
            Know what to study today, what needs revision, and where to focus next.
          </h1>
          <p className="hero-subtitle">
            REVISEM organizes your study plans, subjects, and topics into an adaptive revision
            workflow tailored to your daily time capacity and recall performance.
          </p>

          <div className="hero-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary">
                Open Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">
                  Create free account
                  <ArrowRight size={16} />
                </Link>
                <Link to="/login" className="btn btn-secondary">
                  Sign in to existing account
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="feature-grid" aria-label="Core capabilities">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <article key={title} className="card">
              <div className="stat-icon" style={{ marginBottom: '12px' }} aria-hidden="true">
                <Icon size={18} />
              </div>
              <h2 className="card-title">{title}</h2>
              <p className="card-subtitle" style={{ marginTop: '6px', lineHeight: 1.55 }}>
                {description}
              </p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
