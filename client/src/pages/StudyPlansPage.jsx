import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Calendar,
  Clock,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import Modal from '../components/Modal';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../hooks/useAuth';
import { planService } from '../services/planService';
import { formatDate, formatMinutes, toDateInputValue } from '../utils/formatters';

const buildInitialForm = (defaultCapacity) => ({
  title: '',
  description: '',
  targetDate: '',
  dailyCapacityMinutes: String(defaultCapacity || 120),
});

const StudyPlansPage = () => {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(() =>
    buildInitialForm(user?.default_daily_capacity_minutes)
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [planToDelete, setPlanToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await planService.list('all');
      setPlans(response.data.plans || []);
    } catch (err) {
      setError(err.message || 'Failed to load study plans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setForm(buildInitialForm(user?.default_daily_capacity_minutes));
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setForm({
      title: plan.title,
      description: plan.description || '',
      targetDate: toDateInputValue(plan.target_date),
      dailyCapacityMinutes: String(plan.daily_capacity_minutes),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSavePlan = async (event) => {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);

    const payload = {
      title: form.title,
      description: form.description,
      targetDate: form.targetDate || null,
      dailyCapacityMinutes: Number(form.dailyCapacityMinutes),
    };

    try {
      if (editingPlan) {
        await planService.update(editingPlan.id, payload);
      } else {
        await planService.create(payload);
      }
      setModalOpen(false);
      await loadPlans();
    } catch (err) {
      setFormError(err.message || 'Failed to save study plan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleArchive = async (plan) => {
    setError('');
    try {
      await planService.update(plan.id, { isArchived: !plan.is_archived });
      await loadPlans();
    } catch (err) {
      setError(err.message || 'Failed to update plan archive state.');
    }
  };

  const handleDeletePlan = async () => {
    if (!planToDelete) {
      return;
    }
    setDeleting(true);
    setError('');

    try {
      await planService.remove(planToDelete.id);
      setPlanToDelete(null);
      await loadPlans();
    } catch (err) {
      setError(err.message || 'Failed to delete study plan.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredPlans = plans.filter((plan) => {
    if (filter === 'active') {
      return !plan.is_archived;
    }
    if (filter === 'archived') {
      return plan.is_archived;
    }
    return true;
  });

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Study Plans</h1>
          <p className="page-subtitle">
            Organize exams, courses, or skill tracks with target dates and daily capacity.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          New Study Plan
        </button>
      </header>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="filter-bar">
        <div className="tab-group" role="tablist" aria-label="Filter study plans">
          {[
            { id: 'active', label: 'Active' },
            { id: 'archived', label: 'Archived' },
            { id: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`tab-btn ${filter === tab.id ? 'active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="form-hint">
          Showing {filteredPlans.length} of {plans.length} plan{plans.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <LoadingState message="Loading study plans..." />
      ) : filteredPlans.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={filter === 'archived' ? 'No archived study plans' : 'No study plans yet'}
          description={
            filter === 'archived'
              ? 'Archived plans appear here when you pause or finish a study track.'
              : 'Create a study plan to start adding subjects and topics.'
          }
          action={
            filter !== 'archived' && (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                <Plus size={15} />
                Create your first plan
              </button>
            )
          }
        />
      ) : (
        <div className="cards-grid">
          {filteredPlans.map((plan) => (
            <article key={plan.id} className="card plan-card">
              <div>
                <div className="card-header" style={{ marginBottom: '6px' }}>
                  <h2 className="card-title">{plan.title}</h2>
                  {plan.is_archived && <span className="badge badge-neutral">Archived</span>}
                </div>
                {plan.description && <p className="card-subtitle">{plan.description}</p>}
              </div>

              <div className="plan-meta-row">
                <span className="plan-meta-item">
                  <Clock size={14} />
                  {formatMinutes(plan.daily_capacity_minutes)}/day
                </span>
                <span className="plan-meta-item">
                  <Calendar size={14} />
                  {formatDate(plan.target_date)}
                </span>
              </div>

              <ProgressBar
                label={`${plan.subject_count || 0} subjects · Topics completed`}
                value={plan.completed_topic_count || 0}
                max={plan.topic_count || 0}
              />

              <div className="plan-actions">
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => openEditModal(plan)}
                    aria-label={`Edit ${plan.title}`}
                    title="Edit plan"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleToggleArchive(plan)}
                    aria-label={plan.is_archived ? `Restore ${plan.title}` : `Archive ${plan.title}`}
                    title={plan.is_archived ? 'Restore plan' : 'Archive plan'}
                  >
                    {plan.is_archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => setPlanToDelete(plan)}
                    aria-label={`Delete ${plan.title}`}
                    title="Delete plan"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <Link to={`/plans/${plan.id}`} className="btn btn-secondary btn-sm">
                  Open
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        title={editingPlan ? 'Edit Study Plan' : 'Create Study Plan'}
        onClose={() => setModalOpen(false)}
      >
        <ErrorBanner message={formError} onDismiss={() => setFormError('')} />

        <form className="form-stack" onSubmit={handleSavePlan}>
          <div className="form-field">
            <label className="form-label" htmlFor="plan-title">
              Plan name
            </label>
            <input
              id="plan-title"
              type="text"
              className="form-input"
              placeholder="e.g., AWS Solutions Architect Prep"
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              minLength={2}
              maxLength={160}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="plan-description">
              Description
            </label>
            <textarea
              id="plan-description"
              className="form-textarea"
              placeholder="Goals, exam scope, or study notes..."
              value={form.description}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, description: event.target.value }))
              }
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label" htmlFor="plan-target-date">
                Target completion date
              </label>
              <input
                id="plan-target-date"
                type="date"
                className="form-input"
                value={form.targetDate}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, targetDate: event.target.value }))
                }
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="plan-capacity">
                Daily capacity (minutes)
              </label>
              <input
                id="plan-capacity"
                type="number"
                className="form-input"
                min={15}
                max={720}
                value={form.dailyCapacityMinutes}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, dailyCapacityMinutes: event.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingPlan ? 'Save changes' : 'Create plan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(planToDelete)}
        title="Delete Study Plan"
        onClose={() => setPlanToDelete(null)}
      >
        <p className="card-subtitle" style={{ marginBottom: '18px', fontSize: '0.9rem' }}>
          Are you sure you want to permanently delete{' '}
          <strong>{planToDelete?.title}</strong>? All subjects, topics, and revisions inside this
          plan will also be deleted.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPlanToDelete(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDeletePlan}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete permanently'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default StudyPlansPage;
