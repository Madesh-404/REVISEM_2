const StatCard = ({ label, value, hint, icon: Icon }) => {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="stat-icon" aria-hidden="true">
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <p className="stat-hint">{hint}</p>}
    </article>
  );
};

export default StatCard;
