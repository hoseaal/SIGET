import { Link } from 'react-router-dom'

export default function NotFoundPage () {
  return (
    <div className="card-cet p-5 text-center">
      <i className="bx bx-map-alt text-primary" style={{ fontSize: '3.5rem' }}></i>
      <h4 className="mt-3 mb-2">Página no encontrada</h4>
      <p className="text-muted mb-4">
        La ruta que intentaste abrir no existe o fue movida.
      </p>
      <div>
        <Link to="/" className="btn btn-primary">
          <i className="bx bx-home me-1"></i>
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
