export default function Loading ({ message = 'Cargando información...' }) {
  return (
    <div className="d-flex align-items-center justify-content-center py-5 text-muted gap-2">
      <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
      <span>{message}</span>
    </div>
  )
}
