const EmptyState = ({ icon: Icon, title, description, action }) => {
  return (
    <div className="state-box">
      {Icon && (
        <span className="state-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <h3 className="state-title">{title}</h3>
      {description && <p className="state-desc">{description}</p>}
      {action && <div style={{ marginTop: '6px' }}>{action}</div>}
    </div>
  );
};

export default EmptyState;
