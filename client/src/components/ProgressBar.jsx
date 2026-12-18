const ProgressBar = ({ label, value, max, color = 'var(--color-primary)' }) => {
  const safeMax = max > 0 ? max : 0;
  const percent = safeMax > 0 ? Math.min(100, Math.round((value / safeMax) * 100)) : 0;

  return (
    <div className="progress-wrap">
      {label && (
        <div className="progress-header">
          <span>{label}</span>
          <span>
            {value}/{safeMax} ({percent}%)
          </span>
        </div>
      )}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="progress-fill"
          style={{ width: `${percent}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
