const StatusBadge = ({ status, t }) => {
  return <span className={`status status-${status}`}>{t ? t(`status.${status}`) : status}</span>;
};

export default StatusBadge;
