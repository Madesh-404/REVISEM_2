import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  FolderKanban,
  Layers,
  Plus,
  Settings,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import ProgressBar from '../components/ProgressBar';
import StatCard from '../components/StatCard';
import WorkloadChart from '../components/WorkloadChart';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { formatDate, formatMinutes, getLocalTodayIso } from '../utils/formatters';

const STATUS_BADGE = {
  COMPLETED: { label: 'Completed', tone: 'success' },
  SKIPPED: { label: 'Skipped', tone: 'warning' },
  IN_PROGRESS: { label: 'In Progress', tone: 'primary' },
  SCHEDULED: { label: 'Scheduled', tone: 'neutral' },
};

const DashboardPage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getSummary(getLocalTodayIso());
      setSummary(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <LoadingState message="Loading live analytics..." />;
  }

  const overview = summary?.overview || {
    totalPlans: 0,
    activePlans: 0,
    totalSubjects: 0,
    totalTopics: 0,
    completedTopics: 0,
    progressPercent: 0,
  };

  const rev = summary?.revisionSummary || {
    todayCount: 0,
    overdueCount: 0,
    upcomingCount: 0,
    completedCount: 0,
    skippedCount: 0,
    inProgressCount: 0,
    recallBreakdown: { poor: 0, average: 0, excellent: 0 },
  };

  const capacity = summary?.capacitySummary || {
    dailyCapacityMinutes: user?.default_daily_capacity_minutes ?? 120,
    todayScheduledMinutes: 0,
    overdueMinutes: 0,
    todayTotalWorkloadMinutes: 0,
    isTodayOverloaded: false,
  };

  const activePlans = summary?.activePlans || [];
  const dueNowItems = [...(summary?.overdueQueue || []), ...(summary?.todayQueue || [])].slice(
    0,
    5
  );
  const attentionTopics = summary?.attentionTopics || [];
  const recentActivity = summary?.recentActivity || [];

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            Daily study capacity: {formatMinutes(capacity.dailyCapacityMinutes)} · Today&apos;s
            effective workload: {formatMinutes(capacity.todayTotalWorkloadMinutes)}
          </p>
        </div>

        <div className="quick-actions-row">
          <Link to="/revisions" className="btn btn-primary btn-sm">
            <CalendarClock size={15} />
            Start Revisions
          </Link>
          <Link to="/plans" className="btn btn-secondary btn-sm">
            <Plus size={15} />
            Study Plans
          </Link>
          <Link to="/settings" className="btn btn-ghost btn-sm">
            <Settings size={15} />
            Capacity
          </Link>
        </div>
      </header>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {summary?.overloadWarning && (
        <ErrorBanner
          tone="warning"
          message={`Workload Overload: ${summary.overloadWarning.message}`}
        />
      )}

      {/* Primary KPI Grid */}
      <section className="stats-grid" aria-label="Dashboard key metrics">
        <StatCard
          label="Study Plans"
          value={overview.totalPlans}
          hint={`${overview.activePlans} active`}
          icon={FolderKanban}
        />
        <StatCard
          label="Subjects"
          value={overview.totalSubjects}
          hint="Across all study plans"
          icon={Layers}
        />
        <StatCard
          label="Topics Completed"
          value={`${overview.completedTopics}/${overview.totalTopics}`}
          hint={`${overview.progressPercent}% overall progress`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Today's Revisions"
          value={rev.todayCount}
          hint={`${formatMinutes(capacity.todayScheduledMinutes)} scheduled today`}
          icon={Clock}
        />
        <StatCard
          label="Overdue Revisions"
          value={rev.overdueCount}
          hint={rev.overdueCount > 0 ? 'Needs immediate attention' : 'All caught up'}
          icon={AlertTriangle}
        />
        <StatCard
          label="Upcoming Revisions"
          value={rev.upcomingCount}
          hint="Scheduled for future days"
          icon={BookOpen}
        />
      </section>

      {/* Progress & Capacity Overview */}
      <section className="dashboard-split">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Overall Learning Progress</h2>
              <p className="card-subtitle">
                Topic mastery across your study plans in PostgreSQL.
              </p>
            </div>
            <span className="badge badge-primary">{overview.progressPercent}%</span>
          </div>
          <ProgressBar
            label="Completed topics"
            value={overview.completedTopics}
            max={overview.totalTopics}
          />
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Today&apos;s Capacity Load</h2>
              <p className="card-subtitle">
                Today ({formatMinutes(capacity.todayScheduledMinutes)}) + Overdue (
                {formatMinutes(capacity.overdueMinutes)})
              </p>
            </div>
            <span
              className={`badge ${capacity.isTodayOverloaded ? 'badge-danger' : 'badge-success'}`}
            >
              {capacity.isTodayOverloaded ? 'Overloaded' : 'Within Limit'}
            </span>
          </div>
          <ProgressBar
            label="Effective daily workload"
            value={capacity.todayTotalWorkloadMinutes}
            max={capacity.dailyCapacityMinutes}
            color={capacity.isTodayOverloaded ? 'var(--color-danger)' : 'var(--color-primary)'}
          />
        </article>
      </section>

      {/* 7-Day Workload Chart + Revision Statistics */}
      <section className="dashboard-split">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">7-Day Daily Workload Forecast</h2>
              <p className="card-subtitle">
                Daily scheduled minutes vs {formatMinutes(capacity.dailyCapacityMinutes)} limit
              </p>
            </div>
          </div>
          <WorkloadChart
            days={summary?.workload7Days || []}
            capacityMinutes={capacity.dailyCapacityMinutes}
          />
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Revision Statistics &amp; Recall</h2>
              <p className="card-subtitle">
                {rev.completedCount} completed · {rev.inProgressCount} in progress ·{' '}
                {rev.skippedCount} skipped
              </p>
            </div>
          </div>

          <div className="recall-summary-grid">
            <div className="recall-pill-box">
              <span className="badge badge-danger" style={{ width: 'fit-content' }}>
                Poor Recall
              </span>
              <span className="recall-pill-value">{rev.recallBreakdown.poor}</span>
              <span className="form-hint">Re-queued next day</span>
            </div>

            <div className="recall-pill-box">
              <span className="badge badge-warning" style={{ width: 'fit-content' }}>
                Average Recall
              </span>
              <span className="recall-pill-value">{rev.recallBreakdown.average}</span>
              <span className="form-hint">Moderate spacing</span>
            </div>

            <div className="recall-pill-box">
              <span className="badge badge-success" style={{ width: 'fit-content' }}>
                Excellent Recall
              </span>
              <span className="recall-pill-value">{rev.recallBreakdown.excellent}</span>
              <span className="form-hint">Extended spacing</span>
            </div>
          </div>
        </article>
      </section>

      {/* What should I study today? + Which topics require attention? */}
      <section className="dashboard-split">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Due Today &amp; Overdue</h2>
              <p className="card-subtitle">Prioritized by overdue status, priority, and difficulty.</p>
            </div>
            <Link to="/revisions" className="btn btn-ghost btn-sm">
              Open queue
              <ArrowRight size={14} />
            </Link>
          </div>

          {dueNowItems.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Nothing due right now"
              description="Check upcoming revisions or add new topics to a study plan."
            />
          ) : (
            <div className="compact-list">
              {dueNowItems.map((item) => {
                const isOverdue = item.scheduled_date.slice(0, 10) < summary.todayIso;
                return (
                  <div key={item.id} className="compact-row">
                    <div className="compact-row-main">
                      <span
                        className="subject-dot"
                        style={{ backgroundColor: item.subject_color || 'var(--color-primary)' }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div className="compact-row-title">{item.topic_name}</div>
                        <div className="compact-row-meta">
                          {item.subject_name} · {formatMinutes(item.estimated_minutes)}
                        </div>
                      </div>
                    </div>

                    <span className={`badge ${isOverdue ? 'badge-danger' : 'badge-primary'}`}>
                      {isOverdue ? 'Overdue' : 'Today'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Topics Requiring Attention</h2>
              <p className="card-subtitle">
                Based on poor recall ratings, overdue backlog, or high difficulty.
              </p>
            </div>
            <Flame size={18} color="var(--color-warning)" />
          </div>

          {attentionTopics.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No struggling topics flagged"
              description="Topics with poor recall ratings or overdue revisions will surface here."
            />
          ) : (
            <div className="compact-list">
              {attentionTopics.map((topic) => (
                <div key={topic.topic_id} className="compact-row">
                  <div className="compact-row-main">
                    <span
                      className="subject-dot"
                      style={{ backgroundColor: topic.subject_color || 'var(--color-primary)' }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="compact-row-title">{topic.topic_name}</div>
                      <div className="compact-row-meta">
                        {topic.study_plan_title} · {topic.subject_name}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    {topic.poor_count > 0 && (
                      <span className="badge badge-danger">{topic.poor_count} poor</span>
                    )}
                    {topic.overdue_count > 0 && (
                      <span className="badge badge-warning">Overdue</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* Recent Activity */}
      <section className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Revision Activity</h2>
            <p className="card-subtitle">Latest scheduled, completed, and skipped revision sessions.</p>
          </div>
          <Link to="/revisions" className="btn btn-ghost btn-sm">
            All revisions
            <ArrowRight size={14} />
          </Link>
        </div>

        {recentActivity.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No revision activity yet"
            description="Create topics inside a study plan to start generating revision activity."
          />
        ) : (
          <div className="compact-list">
            {recentActivity.map((item) => {
              const badge = STATUS_BADGE[item.status] || STATUS_BADGE.SCHEDULED;
              return (
                <div key={item.id} className="compact-row">
                  <div className="compact-row-main">
                    <span
                      className="subject-dot"
                      style={{ backgroundColor: item.subject_color || '#4f46e5' }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="compact-row-title">{item.topic_name}</div>
                      <div className="compact-row-meta">
                        {item.study_plan_title} · {item.subject_name} · Scheduled{' '}
                        {formatDate(item.scheduled_date)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    {item.recall_rating && (
                      <span className="badge badge-neutral">{item.recall_rating}</span>
                    )}
                    <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Study Plans */}
      <section aria-labelledby="active-plans-heading">
        <div className="card-header" style={{ marginBottom: '12px' }}>
          <h2 id="active-plans-heading" className="card-title">
            Active Study Plans
          </h2>
          <Link to="/plans" className="btn btn-ghost btn-sm">
            View all
            <ArrowRight size={14} />
          </Link>
        </div>

        {activePlans.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No active study plans yet"
            description="Create your first study plan, add subjects, and populate topics to build your revision schedule."
            action={
              <Link to="/plans" className="btn btn-primary btn-sm">
                <Plus size={15} />
                Create Study Plan
              </Link>
            }
          />
        ) : (
          <div className="cards-grid">
            {activePlans.map((plan) => (
              <article key={plan.id} className="card plan-card">
                <div>
                  <h3 className="card-title">{plan.title}</h3>
                  {plan.description && <p className="card-subtitle">{plan.description}</p>}
                </div>

                <div className="plan-meta-row">
                  <span className="plan-meta-item">{plan.subject_count || 0} subjects</span>
                  <span className="plan-meta-item">
                    {formatMinutes(plan.daily_capacity_minutes)}/day
                  </span>
                  <span className="plan-meta-item">Target: {formatDate(plan.target_date)}</span>
                </div>

                <ProgressBar
                  label="Topics completed"
                  value={plan.completed_topic_count || 0}
                  max={plan.topic_count || 0}
                />

                <div className="plan-actions">
                  <span className="form-hint">
                    {plan.topic_count || 0} topic{plan.topic_count === 1 ? '' : 's'}
                  </span>
                  <Link to={`/plans/${plan.id}`} className="btn btn-secondary btn-sm">
                    Open plan
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
