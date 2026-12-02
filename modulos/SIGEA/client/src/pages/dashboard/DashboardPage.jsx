import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import Loading from '../../components/Loading.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { listEntes } from '../../api/entes.js'
import { listAuditorias } from '../../api/auditorias.js'
import { listSolicitudes } from '../../api/solicitudes.js'
import { listCedulas } from '../../api/cedulas.js'
import { formatDate } from '../../utils/format.js'

const KPI_STYLES = [
  { key: 'entes', label: 'Entes registrados', icon: 'bx bx-buildings', tone: 'blue' },
  { key: 'auditorias', label: 'Expedientes en curso', icon: 'bx bx-folder-open', tone: 'green' },
  { key: 'solicitudes', label: 'Solicitudes en espera', icon: 'bx bx-file', tone: 'gold' },
  { key: 'cedulas', label: 'Cédulas registradas', icon: 'bx bx-id-card', tone: 'purple' },
]

export default function DashboardPage () {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({ entes: [], auditorias: [], solicitudes: [], cedulas: [] })

  useEffect(() => {
    let active = true

    Promise.all([listEntes(), listAuditorias(), listSolicitudes(), listCedulas()])
      .then(([entes, auditorias, solicitudes, cedulas]) => {
        if (active) setData({ entes, auditorias, solicitudes, cedulas })
      })
      .catch((error) => toast.error(error.message || 'No se pudo cargar el panel'))
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [])

  if (loading) return <Loading />

  const counts = {
    entes: data.entes.length,
    auditorias: data.auditorias.filter((item) => item.status === 'EN_CURSO').length,
    solicitudes: data.solicitudes.filter((item) => item.status === 'EN_ESPERA').length,
    cedulas: data.cedulas.length,
  }

  const pendingDetails = data.solicitudes
    .flatMap((solicitud) => solicitud.detalles.map((detalle) => ({ solicitud, detalle })))
    .filter(({ detalle }) => detalle.status === 'EN_ESPERA')
    .slice(0, 6)

  return (
    <>
      <PageHeader
        title={`Hola, ${user?.name || 'usuario'}`}
        subtitle="Resumen general de expedientes y solicitudes de auditoría"
      />

      <div className="row g-3 mb-4">
        {KPI_STYLES.map((kpi) => (
          <div className="col-12 col-sm-6 col-xl-3" key={kpi.key}>
            <div className="kpi-card">
              <span className={`kpi-icon ${kpi.tone}`}>
                <i className={kpi.icon}></i>
              </span>
              <div>
                <div className="kpi-value">{counts[kpi.key]}</div>
                <div className="kpi-label">{kpi.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-7">
          <div className="card-cet">
            <div className="card-header-cet">
              <h6 className="section-title">Últimos expedientes</h6>
              <Link to="/expedientes" className="btn btn-sm btn-outline-primary">
                Ver todos
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-cet align-middle">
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
          <div className="card-cet">
            <div className="card-header-cet">
              <h6 className="section-title">Detalles pendientes</h6>
              <Link to="/solicitudes" className="btn btn-sm btn-outline-primary">
                Ver solicitudes
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-cet align-middle">
                <thead>
                  <tr>
                    <th>Detalle</th>
                    <th>Vence</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingDetails.length === 0 && (
                    <tr>
                      <td colSpan="3" className="text-center text-muted py-4">
                        No hay detalles pendientes
                      </td>
                    </tr>
                  )}
                  {pendingDetails.map(({ detalle }) => (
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
