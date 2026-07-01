export default function StatusBadge({ status }) {
  const map = {
    online: { cls: 'badge-online', dot: 'status-online pulse', label: 'Online' },
    offline: { cls: 'badge-offline', dot: 'status-offline', label: 'Offline' },
    unknown: { cls: 'badge-unknown', dot: 'status-unknown', label: 'Unchecked' },
  };
  const s = map[status] || map.unknown;
  return (
    <span className={`badge ${s.cls}`}>
      <span className={`status-dot ${s.dot}`} />
      {s.label}
    </span>
  );
}
