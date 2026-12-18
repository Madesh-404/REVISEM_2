export const getLocalTodayIso = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatDate = (value) => {
  if (!value) {
    return 'No target date';
  }
  const datePart = String(value).slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return datePart;
  }
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const toDateInputValue = (value) => {
  if (!value) {
    return '';
  }
  return String(value).slice(0, 10);
};

export const formatMinutes = (minutes) => {
  const total = Number(minutes) || 0;
  if (total < 60) {
    return `${total} min`;
  }
  const hours = Math.floor(total / 60);
  const rem = total % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}m`;
};

export const calculatePercent = (completed, total) => {
  if (!total || total <= 0) {
    return 0;
  }
  return Math.round((completed / total) * 100);
};

export const DIFFICULTY_META = {
  EASY: { label: 'Easy', tone: 'success' },
  MEDIUM: { label: 'Medium', tone: 'warning' },
  HARD: { label: 'Hard', tone: 'danger' },
};

export const PRIORITY_META = {
  LOW: { label: 'Low Priority', tone: 'neutral' },
  MEDIUM: { label: 'Medium Priority', tone: 'primary' },
  HIGH: { label: 'High Priority', tone: 'danger' },
};

export const SUBJECT_COLORS = [
  '#059669',
  '#0ea5e9',
  '#4f46e5',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
];
