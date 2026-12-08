import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import StatusBadge from '../../components/StatusBadge.jsx'
import Loading from '../../components/Loading.jsx'
import useResource from '../../hooks/useResource.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { listEntes } from '../../api/entes.js'
import { listAuditorias, listMyAuditorias } from '../../api/auditorias.js'
import { listSolicitudes } from '../../api/solicitudes.js'
import { listCedulas } from '../../api/cedulas.js'
import { GLOBAL_AUDIT_ROLES } from '../../utils/permissions.js'
import { formatDate } from '../../utils/format.js'

const KPI_STYLES = [
  { key: 'entes', label: 'Entes registrados', icon: 'bx bx-buildings', tone: 'primary' },
  { key: 'auditorias', label: 'Expedientes en curso', icon: 'bx bx-folder-open', tone: 'success' },
  { key: 'solicitudes', label: 'Solicitudes en espera', icon: 'bx bx-file', tone: 'warning' },
  { key: 'vencidas', label: 'Solicitudes vencidas', icon: 'bx bx-error-circle', tone: 'danger' },
  { key: 'cedulas', label: 'Cédulas registradas', icon: 'bx bx-id-card', tone: 'secondary' },
]

export default function DashboardPage () {
  const { user } = useAuth()
  const isGlobal = GLOBAL_AUDIT_ROLES.includes(user?.rol)
  const { data, loading } = useResource(
    () => Promise.all([
      listEntes(),
      isGlobal ? listAuditorias() : listMyAuditorias(),
      listSolicitudes(),
      listCedulas(),
    ]).then(([entes, auditorias, solicitudes, cedulas]) => ({
      entes,
      auditorias,
      solicitudes,
      cedulas,
    })),
    [isGlobal],
    { onError: (error) => toast.error(error.message || 'No se pudo cargar el panel') },
  )

  if (loading || !data) return <Loading />

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const pendingDetails = data.solicitudes
    .flatMap((solicitud) => (solicitud.detalles || []).map((detalle) => ({ solicitud, detalle })))
    .filter(({ detalle }) => detalle.status === 'EN_ESPERA')

  const overdueDetails = pendingDetails.filter(({ detalle }) => {
    if (!detalle.dueDate) return false
    const dueDate = new Date(detalle.dueDate)
    return !Number.isNaN(dueDate.getTime()) && dueDate < today
  })

  const upcomingDetails = pendingDetails
    .filter(({ detalle }) => {
      if (!detalle.dueDate) return false
      const dueDate = new Date(detalle.dueDate)
      return !Number.isNaN(dueDate.getTime()) && dueDate >= today
    })
    .sort((a, b) => new Date(a.detalle.dueDate) - new Date(b.detalle.dueDate))
    .slice(0, 6)

  const counts = {
    entes: data.entes.length,
    auditorias: data.auditorias.filter((item) => item.status === 'EN_CURSO').length,
    solicitudes: pendingDetails.length,
    vencidas: overdueDetails.length,
    cedulas: data.cedulas.length,
  }

  return (
    <>
      <div
        className="card border-0 mb-4"
        style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
      >
        <div className="card-body py-3">
          <h5 className="mb-0 text-white">
            <i className="bx bx-user-circle me-2"></i>
            ¡Bienvenido {user?.name || 'usuario'}!
          </h5>
          <small className="opacity-75 text-white-50">
            {isGlobal
              ? 'Resumen general de expedientes y solicitudes de auditoría'
              : 'Resumen de tus expedientes y solicitudes asignadas'}
          </small>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {KPI_STYLES.map((kpi) => (
          <div className="col-12 col-sm-6 col-xl" key={kpi.key}>
            <div className="card h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <span className={`kpi-icon bg-label-${kpi.tone} text-${kpi.tone}`}>
                  <i className={kpi.icon}></i>
                </span>
                <div>
                  <div className="kpi-value">{counts[kpi.key]}</div>
                  <div className="kpi-label">{kpi.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-7">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="mb-0">Últimos expedientes</h6>
              <Link to="/expedientes" className="btn btn-sm btn-outline-primary">
                Ver todos
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Número</th>
                    <th>Ente</th>
                    <th>Tipo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {data.auditorias.slice(0, 5).map((auditoria) => (
                    <tr key={auditoria.id}>
                      <td>
                        <Link to={`/expedientes/${auditoria.id}`}>{auditoria.auditNumber}</Link>
                      </td>
                      <td>{auditoria.ente?.name}</td>
                      <td>{auditoria.tipo?.nameType}</td>
                      <td><StatusBadge status={auditoria.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="mb-0">Próximos vencimientos</h6>
              <Link to="/solicitudes" className="btn btn-sm btn-outline-primary">
                Ver solicitudes
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Detalle</th>
                    <th>Vence</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingDetails.length === 0 && (
                    <tr>
                      <td colSpan="3" className="text-center text-muted py-4">
                        No hay detalles pendientes
                      </td>
                    </tr>
                  )}
                  {upcomingDetails.map(({ detalle }) => (
                    <tr key={detalle.id}>
                      <td className="text-truncate" style={{ maxWidth: 220 }}>
                        {detalle.detailRequest}
                      </td>
                      <td>{formatDate(detalle.dueDate)}</td>
                      <td><StatusBadge status={detalle.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
