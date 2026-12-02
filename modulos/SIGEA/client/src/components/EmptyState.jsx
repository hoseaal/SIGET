export default function EmptyState ({ icon = 'bx bx-inbox', title = 'Sin datos', message }) {
  return (
    <div className="empty-state">
      <i className={icon}></i>
      <div className="fw-semibold">{title}</div>
      {message && <div className="small">{message}</div>}
    </div>
  )
}
