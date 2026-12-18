import { Check, Clock, Pencil, Trash2 } from 'lucide-react';
import { DIFFICULTY_META, PRIORITY_META, formatMinutes } from '../utils/formatters';

const TopicCard = ({ topic, onToggleComplete, onEdit, onDelete, busy = false }) => {
  const difficulty = DIFFICULTY_META[topic.difficulty] || DIFFICULTY_META.MEDIUM;
  const priority = PRIORITY_META[topic.priority] || PRIORITY_META.MEDIUM;

  return (
    <article className={`topic-card ${topic.is_completed ? 'completed' : ''}`}>
      <div className="topic-left">
        <button
          type="button"
          className={`topic-check-btn ${topic.is_completed ? 'checked' : ''}`}
          onClick={() => onToggleComplete(topic)}
          disabled={busy}
          aria-label={
            topic.is_completed
              ? `Mark ${topic.name} as incomplete`
              : `Mark ${topic.name} as completed`
          }
          title={topic.is_completed ? 'Mark incomplete' : 'Mark completed'}
        >
          {topic.is_completed && <Check size={14} strokeWidth={3} />}
        </button>

        <div className="topic-body">
          <h4 className="topic-name">{topic.name}</h4>
          {topic.description && <p className="topic-desc">{topic.description}</p>}

          <div className="topic-badges">
            <span className={`badge badge-${difficulty.tone}`}>{difficulty.label}</span>
            <span className={`badge badge-${priority.tone}`}>{priority.label}</span>
            <span className="badge badge-neutral">
              <Clock size={12} />
              {formatMinutes(topic.estimated_minutes)}
            </span>
          </div>
        </div>
      </div>

      <div className="topic-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(topic)}
          disabled={busy}
          aria-label={`Edit ${topic.name}`}
          title="Edit topic"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          onClick={() => onDelete(topic)}
          disabled={busy}
          aria-label={`Delete ${topic.name}`}
          title="Delete topic"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
};

export default TopicCard;
