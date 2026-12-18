import {
  Calendar,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import {
  DIFFICULTY_META,
  PRIORITY_META,
  formatDate,
  formatMinutes,
} from '../utils/formatters';

const STATUS_META = {
  SCHEDULED: { label: 'Scheduled', tone: 'neutral' },
  IN_PROGRESS: { label: 'In Progress', tone: 'primary' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  SKIPPED: { label: 'Skipped', tone: 'warning' },
};

const RECALL_META = {
  POOR: { label: 'Poor Recall', tone: 'danger' },
  AVERAGE: { label: 'Average Recall', tone: 'warning' },
  EXCELLENT: { label: 'Excellent Recall', tone: 'success' },
};

const RevisionList = ({
  revisions,
  isOverdue = false,
  busyId = null,
  onStart,
  onComplete,
  onSkip,
  onReschedule,
}) => {
  return (
    <div className="topic-list">
      {revisions.map((revision) => {
        const difficulty = DIFFICULTY_META[revision.difficulty] || DIFFICULTY_META.MEDIUM;
        const priority = PRIORITY_META[revision.priority] || PRIORITY_META.MEDIUM;
        const status = STATUS_META[revision.status] || STATUS_META.SCHEDULED;
        const recall = revision.recall_rating ? RECALL_META[revision.recall_rating] : null;
        const isPending =
          revision.status === 'SCHEDULED' || revision.status === 'IN_PROGRESS';
        const isBusy = busyId === revision.id;

        return (
          <article key={revision.id} className="topic-card">
            <div className="topic-left">
              <span
                className="subject-dot"
                style={{
                  backgroundColor: revision.subject_color || 'var(--color-primary)',
                  marginTop: '7px',
                }}
                aria-hidden="true"
              />

              <div className="topic-body">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <h3 className="topic-name">{revision.topic_name}</h3>
                  <span className={`badge badge-${status.tone}`}>{status.label}</span>
                  {isOverdue && isPending && <span className="badge badge-danger">Overdue</span>}
                  {recall && <span className={`badge badge-${recall.tone}`}>{recall.label}</span>}
                </div>

                <p className="topic-desc">
                  {revision.study_plan_title} · {revision.subject_name}
                </p>

                {revision.notes && (
                  <p className="topic-desc" style={{ fontStyle: 'italic' }}>
                    Note: {revision.notes}
                  </p>
                )}

                <div className="topic-badges">
                  <span className={`badge badge-${difficulty.tone}`}>{difficulty.label}</span>
                  <span className={`badge badge-${priority.tone}`}>{priority.label}</span>
                  <span className="badge badge-neutral">
                    <Clock size={12} />
                    {formatMinutes(revision.estimated_minutes)}
                  </span>
                  <span className="badge badge-neutral">
                    <Calendar size={12} />
                    {formatDate(revision.scheduled_date)}
                  </span>
                  <span className="badge badge-neutral">Interval: {revision.interval_days}d</span>
                </div>
              </div>
            </div>

            {isPending && (
              <div className="topic-actions" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {revision.status === 'SCHEDULED' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onStart(revision)}
                    disabled={isBusy}
                  >
                    <Play size={14} />
                    Start
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onComplete(revision)}
                  disabled={isBusy}
                >
                  <CheckCircle2 size={14} />
                  Complete
                </button>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onReschedule(revision)}
                  disabled={isBusy}
                  title="Reschedule date"
                >
                  <RotateCcw size={14} />
                  Move
                </button>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onSkip(revision)}
                  disabled={isBusy}
                  title="Skip this revision"
                >
                  <SkipForward size={14} />
                  Skip
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};

export default RevisionList;
