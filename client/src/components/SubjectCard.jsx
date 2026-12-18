import { Pencil, Trash2 } from 'lucide-react';
import ProgressBar from './ProgressBar';

const SubjectCard = ({ subject, isSelected, onSelect, onEdit, onDelete }) => {
  const topicCount = subject.topic_count ?? 0;
  const completedCount = subject.completed_topic_count ?? 0;

  return (
    <div
      className={`subject-card ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(subject)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(subject);
        }
      }}
    >
      <div className="subject-header">
        <div className="subject-title-wrap">
          <span
            className="subject-dot"
            style={{ backgroundColor: subject.color || 'var(--color-primary)' }}
            aria-hidden="true"
          />
          <span className="subject-name">{subject.name}</span>
        </div>

        <div
          style={{ display: 'flex', gap: '2px' }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(subject)}
            aria-label={`Edit ${subject.name}`}
            title="Edit subject"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDelete(subject)}
            aria-label={`Delete ${subject.name}`}
            title="Delete subject"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {subject.description && <p className="subject-desc">{subject.description}</p>}

      <ProgressBar
        label="Topics completed"
        value={completedCount}
        max={topicCount}
        color={subject.color || 'var(--color-primary)'}
      />
    </div>
  );
};

export default SubjectCard;
