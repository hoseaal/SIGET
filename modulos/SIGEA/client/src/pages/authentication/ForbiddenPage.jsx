import { Link } from 'react-router-dom'

export default function ForbiddenPage () {
  return (
    <div className="card-cet p-4 text-center">
      <i className="bx bx-lock-alt" style={{ fontSize: '3rem', color: '#a1acb8' }}></i>
      <h4 className="mt-3">Acceso denegado</h4>
      <p className="text-muted">
        Su rol no tiene permiso para acceder a este módulo.
      </p>
      <div>
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
