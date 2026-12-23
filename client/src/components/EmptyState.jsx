const EmptyState = ({ title, text }) => {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">
        RB
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
};

export default EmptyState;
