import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import Modal from '../components/Modal';
import ProgressBar from '../components/ProgressBar';
import RevisionList from '../components/RevisionList';
import { planService } from '../services/planService';
import { revisionService } from '../services/revisionService';
import { formatDate, formatMinutes, getLocalTodayIso } from '../utils/formatters';

const RECALL_OPTIONS = [
  {
    value: 'POOR',
    label: 'Poor — Struggled to recall',
    hint: 'Schedules the next revision for tomorrow.',
  },
  {
    value: 'AVERAGE',
    label: 'Average — Recalled with effort',
    hint: 'Uses a moderate interval (~3+ days, adjusted for difficulty & priority).',
  },
  {
    value: 'EXCELLENT',
    label: 'Excellent — Smooth and confident recall',
    hint: 'Expands the interval (~7+ days, adjusted for difficulty & priority).',
  },
];

const RevisionsPage = () => {
  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [scheduleData, setScheduleData] = useState(null);
  const [activeTab, setActiveTab] = useState('today');

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [schedulingMissing, setSchedulingMissing] = useState(false);

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Complete / Recall Modal
  const [completingRevision, setCompletingRevision] = useState(null);
  const [recallRating, setRecallRating] = useState('AVERAGE');
  const [notes, setNotes] = useState('');
  const [submittingModal, setSubmittingModal] = useState(false);

  // Reschedule Modal
  const [reschedulingRevision, setReschedulingRevision] = useState(null);
  const [newDate, setNewDate] = useState('');

  const todayIso = getLocalTodayIso();

  const loadRevisions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [plansRes, revRes] = await Promise.all([
        planService.list('false'),
        revisionService.list({ planId: selectedPlanId, today: todayIso }),
      ]);
      setPlans(plansRes.data.plans || []);
      setScheduleData(revRes.data);
    } catch (err) {
      setError(err.message || 'Failed to load revision schedule.');
    } finally {
      setLoading(false);
    }
  }, [selectedPlanId, todayIso]);

  useEffect(() => {
    loadRevisions();
  }, [loadRevisions]);

  const handleStart = async (revision) => {
    setBusyId(revision.id);
    setError('');
    try {
      await revisionService.start(revision.id);
      setFeedback(`Started revision for "${revision.topic_name}".`);
      await loadRevisions();
    } catch (err) {
      setError(err.message || 'Could not start revision.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSkip = async (revision) => {
    setBusyId(revision.id);
    setError('');
    try {
      await revisionService.skip(revision.id);
      setFeedback(`Skipped revision for "${revision.topic_name}".`);
      await loadRevisions();
    } catch (err) {
      setError(err.message || 'Could not skip revision.');
    } finally {
      setBusyId(null);
    }
  };

  const openCompleteModal = (revision) => {
    setCompletingRevision(revision);
    setRecallRating('AVERAGE');
    setNotes('');
  };

  const handleCompleteSubmit = async (event) => {
    event.preventDefault();
    if (!completingRevision) {
      return;
    }

    setSubmittingModal(true);
    setError('');
    try {
      const response = await revisionService.complete(completingRevision.id, {
        recallRating,
        notes,
        today: todayIso,
      });
      const summary = response.data.adaptiveSummary;
      setCompletingRevision(null);
      setFeedback(
        `Completed "${completingRevision.topic_name}". Next revision scheduled for ${formatDate(
          summary.nextScheduledDate
        )} (in ${summary.nextIntervalDays} day${summary.nextIntervalDays === 1 ? '' : 's'}).`
      );
      await loadRevisions();
    } catch (err) {
      setError(err.message || 'Could not complete revision.');
    } finally {
      setSubmittingModal(false);
    }
  };

  const openRescheduleModal = (revision) => {
    setReschedulingRevision(revision);
    setNewDate(todayIso);
  };

  const handleRescheduleSubmit = async (event) => {
    event.preventDefault();
    if (!reschedulingRevision) {
      return;
    }

    setSubmittingModal(true);
    setError('');
    try {
      await revisionService.reschedule(reschedulingRevision.id, { scheduledDate: newDate });
      setReschedulingRevision(null);
      setFeedback(
        `Moved "${reschedulingRevision.topic_name}" to ${formatDate(newDate)}.`
      );
      await loadRevisions();
    } catch (err) {
      setError(err.message || 'Could not reschedule revision.');
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleScheduleMissing = async () => {
    setSchedulingMissing(true);
    setError('');
    try {
      const response = await revisionService.scheduleMissing({ today: todayIso });
      setFeedback(
        `Scheduled ${response.data.scheduledCount} unscheduled topic(s) for tomorrow.`
      );
      await loadRevisions();
    } catch (err) {
      setError(err.message || 'Could not schedule missing topics.');
    } finally {
      setSchedulingMissing(false);
    }
  };

  const groups = scheduleData?.groups || {
    overdue: [],
    today: [],
    upcoming: [],
    history: [],
  };
  const capacity = scheduleData?.capacitySummary;
  const overloadWarning = scheduleData?.overloadWarning;
  const unscheduledCount = scheduleData?.unscheduledTopicsCount || 0;

  const tabs = [
    { id: 'today', label: `Today (${groups.today.length})` },
    { id: 'overdue', label: `Overdue (${groups.overdue.length})` },
    { id: 'upcoming', label: `Upcoming (${groups.upcoming.length})` },
    { id: 'history', label: `History (${groups.history.length})` },
  ];

  const activeList = groups[activeTab] || [];

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Revision Queue</h1>
          <p className="page-subtitle">
            Prioritized by urgency, capacity-checked, and adapted to your recall performance.
          </p>
        </div>

        <div style={{ minWidth: '220px' }}>
          <label htmlFor="revision-plan-filter" className="sr-only" style={{ display: 'none' }}>
            Filter by study plan
          </label>
          <select
            id="revision-plan-filter"
            className="form-select"
            value={selectedPlanId}
            onChange={(event) => setSelectedPlanId(event.target.value)}
            aria-label="Filter revisions by study plan"
          >
            <option value="">All active study plans</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.title}
              </option>
            ))}
          </select>
        </div>
      </header>

      <ErrorBanner message={error} onDismiss={() => setError('')} />
      <ErrorBanner message={feedback} tone="success" onDismiss={() => setFeedback('')} />

      {overloadWarning && (
        <div className="banner banner-warning" role="alert">
          <div className="banner-content">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Capacity Overload Warning:</strong> {overloadWarning.message}
            </div>
          </div>
        </div>
      )}

      {unscheduledCount > 0 && (
        <div className="banner banner-info">
          <div className="banner-content">
            <Sparkles size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              You have <strong>{unscheduledCount}</strong> active topic
              {unscheduledCount === 1 ? '' : 's'} without a scheduled revision yet.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleScheduleMissing}
            disabled={schedulingMissing}
          >
            {schedulingMissing ? 'Scheduling...' : 'Schedule for tomorrow'}
          </button>
        </div>
      )}

      {capacity && (
        <section className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Today&apos;s Capacity Load</h2>
              <p className="card-subtitle">
                Today: {formatMinutes(capacity.todayScheduledMinutes)} · Overdue:{' '}
                {formatMinutes(capacity.overdueMinutes)} · Daily limit:{' '}
                {formatMinutes(capacity.dailyCapacityMinutes)}
              </p>
            </div>
            <span
              className={`badge ${capacity.isTodayOverloaded ? 'badge-danger' : 'badge-success'}`}
            >
              {capacity.isTodayOverloaded
                ? `+${formatMinutes(capacity.todayExcessMinutes)} over`
                : 'Within capacity'}
            </span>
          </div>

          <ProgressBar
            label="Effective workload (today + overdue)"
            value={capacity.todayTotalWorkloadMinutes}
            max={capacity.dailyCapacityMinutes}
            color={capacity.isTodayOverloaded ? 'var(--color-danger)' : 'var(--color-primary)'}
          />
        </section>
      )}

      <div className="filter-bar">
        <div className="tab-group" role="tablist" aria-label="Revision time buckets">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Building your revision queue..." />
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={activeTab === 'history' ? CheckCircle2 : CalendarClock}
          title={`No ${activeTab} revisions`}
          description={
            activeTab === 'today'
              ? 'Nothing is due today. Check Overdue or Upcoming tabs, or add new topics to a study plan.'
              : activeTab === 'overdue'
                ? 'Great work! You have zero overdue revisions.'
                : 'Add topics inside your study plans to automatically generate scheduled revisions.'
          }
          action={
            <Link to="/plans" className="btn btn-secondary btn-sm">
              <FolderKanban size={15} />
              View Study Plans
            </Link>
          }
        />
      ) : (
        <RevisionList
          revisions={activeList}
          isOverdue={activeTab === 'overdue'}
          busyId={busyId}
          onStart={handleStart}
          onComplete={openCompleteModal}
          onSkip={handleSkip}
          onReschedule={openRescheduleModal}
        />
      )}

      {/* Complete Revision & Recall Rating Modal */}
      <Modal
        isOpen={Boolean(completingRevision)}
        title={`Complete Revision: ${completingRevision?.topic_name || ''}`}
        onClose={() => setCompletingRevision(null)}
      >
        <form className="form-stack" onSubmit={handleCompleteSubmit}>
          <div className="form-field">
            <span className="form-label">How well did you recall this topic?</span>
            <div className="form-stack" style={{ gap: '8px', marginTop: '4px' }}>
              {RECALL_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border:
                      recallRating === option.value
                        ? '1px solid var(--color-primary)'
                        : '1px solid var(--color-border)',
                    backgroundColor:
                      recallRating === option.value
                        ? 'var(--color-primary-soft)'
                        : 'var(--color-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="recallRating"
                    value={option.value}
                    checked={recallRating === option.value}
                    onChange={(event) => setRecallRating(event.target.value)}
                    style={{ marginTop: '3px' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{option.label}</div>
                    <div className="form-hint">{option.hint}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="revision-notes">
              Reflection notes (optional)
            </label>
            <textarea
              id="revision-notes"
              className="form-textarea"
              placeholder="What tripped you up or what should you review next time?"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCompletingRevision(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submittingModal}>
              {submittingModal ? 'Scheduling next...' : 'Complete & schedule next'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(reschedulingRevision)}
        title={`Move Revision: ${reschedulingRevision?.topic_name || ''}`}
        onClose={() => setReschedulingRevision(null)}
      >
        <form className="form-stack" onSubmit={handleRescheduleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="reschedule-date">
              New scheduled date
            </label>
            <input
              id="reschedule-date"
              type="date"
              className="form-input"
              value={newDate}
              onChange={(event) => setNewDate(event.target.value)}
              required
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReschedulingRevision(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submittingModal}>
              {submittingModal ? 'Updating...' : 'Save date'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default RevisionsPage;
