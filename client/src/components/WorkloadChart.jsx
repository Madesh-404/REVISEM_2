import { formatMinutes } from '../utils/formatters';

const formatWeekdayLabel = (isoDate, isToday) => {
  if (isToday) {
    return 'Today';
  }
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString(undefined, { weekday: 'short' });
};

const WorkloadChart = ({ days = [], capacityMinutes = 120 }) => {
  const maxMinutes = Math.max(
    capacityMinutes,
    ...days.map((day) => day.scheduledMinutes || 0),
    30
  );

  return (
    <div className="workload-chart" role="img" aria-label="7-day revision workload forecast">
      {days.map((day) => {
        const heightPercent = Math.round(((day.scheduledMinutes || 0) / maxMinutes) * 100);
        return (
          <div key={day.date} className="workload-col">
            <span className="workload-minutes">
              {day.scheduledMinutes > 0 ? `${day.scheduledMinutes}m` : '0m'}
            </span>
            <div
              className="workload-track"
              title={`${day.date}: ${formatMinutes(day.scheduledMinutes)} scheduled (${day.taskCount} revision${day.taskCount === 1 ? '' : 's'})`}
            >
              <div
                className={`workload-fill ${day.isOverloaded ? 'overloaded' : ''}`}
                style={{ height: `${heightPercent}%` }}
              />
            </div>
            <span className={`workload-day-label ${day.isToday ? 'today' : ''}`}>
              {formatWeekdayLabel(day.date, day.isToday)}
            </span>
            <span className="workload-task-count">
              {day.taskCount} {day.taskCount === 1 ? 'task' : 'tasks'}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default WorkloadChart;
