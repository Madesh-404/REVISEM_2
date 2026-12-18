import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Layers,
  Plus,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import LoadingState from '../components/LoadingState';
import Modal from '../components/Modal';
import ProgressBar from '../components/ProgressBar';
import SubjectCard from '../components/SubjectCard';
import TopicCard from '../components/TopicCard';
import { planService } from '../services/planService';
import { subjectService } from '../services/subjectService';
import { topicService } from '../services/topicService';
import {
  SUBJECT_COLORS,
  formatDate,
  formatMinutes,
  getLocalTodayIso,
} from '../utils/formatters';

const INITIAL_SUBJECT_FORM = {
  name: '',
  description: '',
  color: SUBJECT_COLORS[0],
};

const INITIAL_TOPIC_FORM = {
  name: '',
  description: '',
  difficulty: 'MEDIUM',
  priority: 'MEDIUM',
  estimatedMinutes: '30',
};

const StudyPlanDetailPage = () => {
  const { planId } = useParams();

  const [plan, setPlan] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [topics, setTopics] = useState([]);

  const [loadingPlan, setLoadingPlan] = useState(true);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [error, setError] = useState('');
  const [scheduleFeedback, setScheduleFeedback] = useState(null);
  const [busyTopicId, setBusyTopicId] = useState(null);

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [subjectForm, setSubjectForm] = useState(INITIAL_SUBJECT_FORM);
  const [subjectSubmitting, setSubjectSubmitting] = useState(false);
  const [subjectFormError, setSubjectFormError] = useState('');
  const [subjectToDelete, setSubjectToDelete] = useState(null);

  // Topic modal state
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [topicForm, setTopicForm] = useState(INITIAL_TOPIC_FORM);
  const [topicSubmitting, setTopicSubmitting] = useState(false);
  const [topicFormError, setTopicFormError] = useState('');
  const [topicToDelete, setTopicToDelete] = useState(null);

  const loadPlan = useCallback(async () => {
    setLoadingPlan(true);
    setError('');
    try {
      const response = await planService.getById(planId);
      const loadedPlan = response.data.plan;
      const loadedSubjects = loadedPlan.subjects || [];
      setPlan(loadedPlan);
      setSubjects(loadedSubjects);
      setSelectedSubjectId((prev) => {
        if (prev && loadedSubjects.some((item) => item.id === prev)) {
          return prev;
        }
        return loadedSubjects[0]?.id || null;
      });
    } catch (err) {
      setError(err.message || 'Failed to load study plan.');
    } finally {
      setLoadingPlan(false);
    }
  }, [planId]);

  const loadTopics = useCallback(async (subjectId) => {
    if (!subjectId) {
      setTopics([]);
      return;
    }

    setLoadingTopics(true);
    try {
      const response = await topicService.listBySubject(subjectId);
      setTopics(response.data.topics || []);
    } catch (err) {
      setError(err.message || 'Failed to load topics.');
    } finally {
      setLoadingTopics(false);
    }
  }, []);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  useEffect(() => {
    loadTopics(selectedSubjectId);
  }, [selectedSubjectId, loadTopics]);

  const selectedSubject = subjects.find((item) => item.id === selectedSubjectId) || null;

  // Subject CRUD handlers
  const openCreateSubject = () => {
    setEditingSubject(null);
    setSubjectForm(INITIAL_SUBJECT_FORM);
    setSubjectFormError('');
    setSubjectModalOpen(true);
  };

  const openEditSubject = (subject) => {
    setEditingSubject(subject);
    setSubjectForm({
      name: subject.name,
      description: subject.description || '',
      color: subject.color || SUBJECT_COLORS[0],
    });
    setSubjectFormError('');
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (event) => {
    event.preventDefault();
    setSubjectFormError('');
    setSubjectSubmitting(true);

    try {
      if (editingSubject) {
        await subjectService.update(editingSubject.id, subjectForm);
      } else {
        const res = await subjectService.create(planId, subjectForm);
        setSelectedSubjectId(res.data.subject.id);
      }
      setSubjectModalOpen(false);
      await loadPlan();
    } catch (err) {
      setSubjectFormError(err.message || 'Failed to save subject.');
    } finally {
      setSubjectSubmitting(false);
    }
  };

  const handleDeleteSubject = async () => {
    if (!subjectToDelete) {
      return;
    }
    setSubjectSubmitting(true);
    try {
      await subjectService.remove(subjectToDelete.id);
      if (selectedSubjectId === subjectToDelete.id) {
        setSelectedSubjectId(null);
      }
      setSubjectToDelete(null);
      await loadPlan();
    } catch (err) {
      setError(err.message || 'Failed to delete subject.');
    } finally {
      setSubjectSubmitting(false);
    }
  };

  // Topic CRUD handlers
  const openCreateTopic = () => {
    setEditingTopic(null);
    setTopicForm(INITIAL_TOPIC_FORM);
    setTopicFormError('');
    setTopicModalOpen(true);
  };

  const openEditTopic = (topic) => {
    setEditingTopic(topic);
    setTopicForm({
      name: topic.name,
      description: topic.description || '',
      difficulty: topic.difficulty,
      priority: topic.priority,
      estimatedMinutes: String(topic.estimated_minutes),
    });
    setTopicFormError('');
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (event) => {
    event.preventDefault();
    if (!selectedSubjectId) {
      return;
    }

    setTopicFormError('');
    setTopicSubmitting(true);

    const payload = {
      name: topicForm.name,
      description: topicForm.description,
      difficulty: topicForm.difficulty,
      priority: topicForm.priority,
      estimatedMinutes: Number(topicForm.estimatedMinutes),
    };

    try {
      if (editingTopic) {
        await topicService.update(editingTopic.id, payload);
      } else {
        const res = await topicService.create(selectedSubjectId, {
          ...payload,
          today: getLocalTodayIso(),
        });
        const scheduledDate = res.data.scheduledRevision?.scheduled_date;
        if (res.data.overloadWarning) {
          setScheduleFeedback({
            tone: 'warning',
            message: `Topic created and scheduled for ${formatDate(
              scheduledDate
            )}. ${res.data.overloadWarning.message}`,
          });
        } else if (scheduledDate) {
          setScheduleFeedback({
            tone: 'success',
            message: `Topic created! Initial revision automatically scheduled for ${formatDate(
              scheduledDate
            )}.`,
          });
        }
      }
      setTopicModalOpen(false);
      await Promise.all([loadPlan(), loadTopics(selectedSubjectId)]);
    } catch (err) {
      setTopicFormError(err.message || 'Failed to save topic.');
    } finally {
      setTopicSubmitting(false);
    }
  };

  const handleToggleTopic = async (topic) => {
    setBusyTopicId(topic.id);
    setError('');
    try {
      await topicService.update(topic.id, { isCompleted: !topic.is_completed });
      await Promise.all([loadPlan(), loadTopics(selectedSubjectId)]);
    } catch (err) {
      setError(err.message || 'Failed to update topic status.');
    } finally {
      setBusyTopicId(null);
    }
  };

  const handleDeleteTopic = async () => {
    if (!topicToDelete) {
      return;
    }
    setTopicSubmitting(true);
    try {
      await topicService.remove(topicToDelete.id);
      setTopicToDelete(null);
      await Promise.all([loadPlan(), loadTopics(selectedSubjectId)]);
    } catch (err) {
      setError(err.message || 'Failed to delete topic.');
    } finally {
      setTopicSubmitting(false);
    }
  };

  if (loadingPlan) {
    return <LoadingState message="Loading study plan workspace..." />;
  }

  if (!plan) {
    return (
      <div>
        <ErrorBanner message={error || 'Study plan not found.'} />
        <Link to="/plans" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to Study Plans
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '14px' }}>
        <Link to="/plans" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={15} />
          Back to Study Plans
        </Link>
      </div>

      <header className="card" style={{ marginBottom: '22px' }}>
        <div className="card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h1 className="page-title">{plan.title}</h1>
              {plan.is_archived && <span className="badge badge-neutral">Archived</span>}
            </div>
            {plan.description && <p className="page-subtitle">{plan.description}</p>}
          </div>

          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateSubject}>
            <Plus size={15} />
            Add Subject
          </button>
        </div>

        <div className="plan-meta-row" style={{ marginBottom: '14px' }}>
          <span className="plan-meta-item">
            <Layers size={14} />
            {plan.subject_count || 0} subjects
          </span>
          <span className="plan-meta-item">
            <BookOpen size={14} />
            {plan.topic_count || 0} topics
          </span>
          <span className="plan-meta-item">
            <Clock size={14} />
            {formatMinutes(plan.daily_capacity_minutes)}/day capacity
          </span>
          <span className="plan-meta-item">
            <Calendar size={14} />
            Target: {formatDate(plan.target_date)}
          </span>
        </div>

        <ProgressBar
          label="Overall plan completion"
          value={plan.completed_topic_count || 0}
          max={plan.topic_count || 0}
        />
      </header>

      <ErrorBanner message={error} onDismiss={() => setError('')} />
      {scheduleFeedback && (
        <ErrorBanner
          message={scheduleFeedback.message}
          tone={scheduleFeedback.tone}
          onDismiss={() => setScheduleFeedback(null)}
        />
      )}

      <div className="detail-workspace">
        {/* Left Column: Subjects */}
        <section aria-labelledby="subjects-heading">
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <h2 id="subjects-heading" className="card-title">
              Subjects ({subjects.length})
            </h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={openCreateSubject}>
              <Plus size={14} />
              Add
            </button>
          </div>

          {subjects.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No subjects yet"
              description="Add subjects to organize topics inside this study plan."
              action={
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={openCreateSubject}
                >
                  <Plus size={14} />
                  Create Subject
                </button>
              }
            />
          ) : (
            <div className="subject-list">
              {subjects.map((subject) => (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  isSelected={subject.id === selectedSubjectId}
                  onSelect={(item) => setSelectedSubjectId(item.id)}
                  onEdit={openEditSubject}
                  onDelete={(item) => setSubjectToDelete(item)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Topics for Selected Subject */}
        <section className="card" aria-labelledby="topics-heading">
          {!selectedSubject ? (
            <EmptyState
              icon={BookOpen}
              title="Select a subject"
              description="Choose a subject on the left (or create one first) to manage its topics."
            />
          ) : (
            <>
              <div className="card-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      className="subject-dot"
                      style={{ backgroundColor: selectedSubject.color || 'var(--color-primary)' }}
                      aria-hidden="true"
                    />
                    <h2 id="topics-heading" className="card-title">
                      {selectedSubject.name} — Topics ({topics.length})
                    </h2>
                  </div>
                  {selectedSubject.description && (
                    <p className="card-subtitle">{selectedSubject.description}</p>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={openCreateTopic}
                >
                  <Plus size={14} />
                  Add Topic
                </button>
              </div>

              {loadingTopics ? (
                <LoadingState message="Loading topics..." />
              ) : topics.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No topics in this subject"
                  description="Break this subject into concrete topics with difficulty, priority, and estimated minutes."
                  action={
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={openCreateTopic}
                    >
                      <Plus size={14} />
                      Add first topic
                    </button>
                  }
                />
              ) : (
                <div className="topic-list">
                  {topics.map((topic) => (
                    <TopicCard
                      key={topic.id}
                      topic={topic}
                      busy={busyTopicId === topic.id}
                      onToggleComplete={handleToggleTopic}
                      onEdit={openEditTopic}
                      onDelete={(item) => setTopicToDelete(item)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Subject Create/Edit Modal */}
      <Modal
        isOpen={subjectModalOpen}
        title={editingSubject ? 'Edit Subject' : 'Create Subject'}
        onClose={() => setSubjectModalOpen(false)}
      >
        <ErrorBanner message={subjectFormError} onDismiss={() => setSubjectFormError('')} />

        <form className="form-stack" onSubmit={handleSaveSubject}>
          <div className="form-field">
            <label className="form-label" htmlFor="subject-name">
              Subject name
            </label>
            <input
              id="subject-name"
              type="text"
              className="form-input"
              placeholder="e.g., Operating Systems"
              value={subjectForm.name}
              onChange={(event) =>
                setSubjectForm((prev) => ({ ...prev, name: event.target.value }))
              }
              maxLength={120}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="subject-description">
              Description
            </label>
            <textarea
              id="subject-description"
              className="form-textarea"
              placeholder="Optional summary of chapters or scope..."
              value={subjectForm.description}
              onChange={(event) =>
                setSubjectForm((prev) => ({ ...prev, description: event.target.value }))
              }
            />
          </div>

          <div className="form-field">
            <span className="form-label">Accent color</span>
            <div className="color-picker-row">
              {SUBJECT_COLORS.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  className={`color-swatch ${subjectForm.color === swatch ? 'active' : ''}`}
                  style={{ backgroundColor: swatch }}
                  onClick={() => setSubjectForm((prev) => ({ ...prev, color: swatch }))}
                  aria-label={`Select color ${swatch}`}
                />
              ))}
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSubjectModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={subjectSubmitting}>
              {subjectSubmitting ? 'Saving...' : editingSubject ? 'Save subject' : 'Create subject'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Subject Delete Modal */}
      <Modal
        isOpen={Boolean(subjectToDelete)}
        title="Delete Subject"
        onClose={() => setSubjectToDelete(null)}
      >
        <p className="card-subtitle" style={{ marginBottom: '18px', fontSize: '0.9rem' }}>
          Delete <strong>{subjectToDelete?.name}</strong> and all of its topics? This cannot be
          undone.
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSubjectToDelete(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDeleteSubject}
            disabled={subjectSubmitting}
          >
            {subjectSubmitting ? 'Deleting...' : 'Delete subject'}
          </button>
        </div>
      </Modal>

      {/* Topic Create/Edit Modal */}
      <Modal
        isOpen={topicModalOpen}
        title={editingTopic ? 'Edit Topic' : 'Add Topic'}
        onClose={() => setTopicModalOpen(false)}
      >
        <ErrorBanner message={topicFormError} onDismiss={() => setTopicFormError('')} />

        <form className="form-stack" onSubmit={handleSaveTopic}>
          <div className="form-field">
            <label className="form-label" htmlFor="topic-name">
              Topic name
            </label>
            <input
              id="topic-name"
              type="text"
              className="form-input"
              placeholder="e.g., Virtual Memory & Page Replacement"
              value={topicForm.name}
              onChange={(event) =>
                setTopicForm((prev) => ({ ...prev, name: event.target.value }))
              }
              maxLength={180}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="topic-description">
              Description
            </label>
            <textarea
              id="topic-description"
              className="form-textarea"
              placeholder="Key concepts or sub-items to recall..."
              value={topicForm.description}
              onChange={(event) =>
                setTopicForm((prev) => ({ ...prev, description: event.target.value }))
              }
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label" htmlFor="topic-difficulty">
                Difficulty
              </label>
              <select
                id="topic-difficulty"
                className="form-select"
                value={topicForm.difficulty}
                onChange={(event) =>
                  setTopicForm((prev) => ({ ...prev, difficulty: event.target.value }))
                }
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="topic-priority">
                Priority
              </label>
              <select
                id="topic-priority"
                className="form-select"
                value={topicForm.priority}
                onChange={(event) =>
                  setTopicForm((prev) => ({ ...prev, priority: event.target.value }))
                }
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="topic-duration">
              Estimated study duration (minutes)
            </label>
            <input
              id="topic-duration"
              type="number"
              className="form-input"
              min={5}
              max={480}
              value={topicForm.estimatedMinutes}
              onChange={(event) =>
                setTopicForm((prev) => ({ ...prev, estimatedMinutes: event.target.value }))
              }
              required
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTopicModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={topicSubmitting}>
              {topicSubmitting ? 'Saving...' : editingTopic ? 'Save topic' : 'Add topic'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Topic Delete Modal */}
      <Modal
        isOpen={Boolean(topicToDelete)}
        title="Delete Topic"
        onClose={() => setTopicToDelete(null)}
      >
        <p className="card-subtitle" style={{ marginBottom: '18px', fontSize: '0.9rem' }}>
          Delete topic <strong>{topicToDelete?.name}</strong>? Any associated revision records will
          also be removed.
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setTopicToDelete(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDeleteTopic}
            disabled={topicSubmitting}
          >
            {topicSubmitting ? 'Deleting...' : 'Delete topic'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default StudyPlanDetailPage;
