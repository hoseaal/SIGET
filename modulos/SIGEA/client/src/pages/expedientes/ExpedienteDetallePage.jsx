import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import Loading from '../../components/Loading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  addTeamMember,
  deleteAuditoria,
  listAuditorias,
  listTeam,
  removeTeamMember,
  updateAuditoria,
} from '../../api/auditorias.js'
import { listSolicitudes } from '../../api/solicitudes.js'
import { listCedulas } from '../../api/cedulas.js'
import { listUsers } from '../../api/users.js'
import { canAccess } from '../../utils/permissions.js'
import { auditRoleLabel, formatDate, formatDateTime, toDateInput } from '../../utils/format.js'

const TABS = [
  { key: 'datos', label: 'Datos' },
  { key: 'equipo', label: 'Equipo' },
  { key: 'solicitudes', label: 'Solicitudes' },
  { key: 'cedulas', label: 'Cédulas' },
]

const STATUS_OPTIONS = ['EN_CURSO', 'CERRADA', 'SUSPENDIDA']
const AUDITORIA_ROLES = ['COORDINADOR', 'AUDITOR', 'ASISTENTE', 'SUPERVISOR']

export default function ExpedienteDetallePage () {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, can } = useAuth()
  const auditId = Number(id)
  const [audit, setAudit] = useState(null)
  const [team, setTeam] = useState([])
  const [solicitudes, setSolicitudes] = useState([])
  const [cedulas, setCedulas] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('datos')
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ status: 'EN_CURSO', startDate: '', endDate: '' })
  const [teamForm, setTeamForm] = useState({ idUser: '', rol: 'AUDITOR' })
  const [removeTarget, setRemoveTarget] = useState(null)
  const [deleteExpediente, setDeleteExpediente] = useState(false)

  const canManageTeam = canAccess(user?.rol, 'expedientes', 'team')

  useEffect(() => {
    let active = true
    setLoading(true)

    const requests = [
      listAuditorias(),
      listTeam(auditId),
      listSolicitudes({ auditId }),
      listCedulas({ auditId }),
      canManageTeam ? listUsers() : Promise.resolve([]),
    ]

    Promise.all(requests)
      .then(([auditorias, teamRows, solicitudRows, cedulaRows, userRows]) => {
        if (!active) return
        const found = auditorias.find((item) => item.id === auditId) || null
        setAudit(found)
        setTeam(teamRows)
        setSolicitudes(solicitudRows)
        setCedulas(cedulaRows)
        setUsers(userRows)
        if (found) {
          setForm({
            status: found.status,
            startDate: toDateInput(found.startDate),
            endDate: toDateInput(found.endDate),
          })
        }
      })
      .catch((error) => toast.error(error.message || 'No se pudo cargar el expediente'))
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [auditId, canManageTeam, reloadKey])

  const reload = () => setReloadKey((value) => value + 1)

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleUpdate = async (event) => {
    event.preventDefault()
    setBusy(true)

    try {
      await updateAuditoria(auditId, {
        status: form.status,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      })
      toast.success('Expediente actualizado correctamente')
      reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo actualizar el expediente')
    } finally {
      setBusy(false)
    }
  }

  const handleAddMember = async (event) => {
    event.preventDefault()

    if (!teamForm.idUser) {
      toast.warning('Seleccione un usuario')
      return
    }

    setBusy(true)
    try {
      await addTeamMember(auditId, {
        idUser: Number(teamForm.idUser),
        rol: teamForm.rol,
      })
      toast.success('Miembro agregado al equipo')
      setTeamForm({ idUser: '', rol: 'AUDITOR' })
      reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo agregar el miembro')
    } finally {
      setBusy(false)
    }
  }

  const handleRemoveMember = async () => {
    setBusy(true)
    try {
      await removeTeamMember(auditId, removeTarget.id)
      toast.success('Miembro eliminado del equipo')
      setRemoveTarget(null)
      reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar el miembro')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteExpediente = async () => {
    setBusy(true)
    try {
      await deleteAuditoria(auditId)
      toast.success('Expediente eliminado correctamente')
      navigate('/expedientes', { replace: true })
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar el expediente')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading />

  if (!audit) {
    return (
      <div className="card-cet p-4 text-center">
        <h5>No se encontró el expediente</h5>
        <Link to="/expedientes" className="btn btn-primary mt-3">Volver a expedientes</Link>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={`Expediente ${audit.auditNumber}`}
        subtitle={`${audit.ente?.name || 'Ente'} · ${audit.tipo?.nameType || 'Tipo'}`}
      >
        <Link to="/expedientes" className="btn btn-outline-secondary">
          <i className="bx bx-arrow-back me-1"></i>Volver
        </Link>
        {can('expedientes', 'delete') && (
          <Button variant="outline-danger" onClick={() => setDeleteExpediente(true)}>
            <i className="bx bx-trash me-1"></i>Eliminar
          </Button>
        )}
      </PageHeader>

      <ul className="nav nav-pills mb-3 gap-1">
        {TABS.map((item) => (
          <li className="nav-item" key={item.key}>
            <button
              type="button"
              className={`nav-link ${tab === item.key ? 'active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>

      {tab === 'datos' && (
        <div className="row g-3">
          <div className="col-12 col-xl-6">
            <div className="card-cet p-3">
              <h6 className="section-title mb-3">Información general</h6>
              <dl className="row mb-0 small">
                <dt className="col-5">Número</dt><dd className="col-7">{audit.auditNumber}</dd>
                <dt className="col-5">Ente</dt><dd className="col-7">{audit.ente?.name}</dd>
                <dt className="col-5">RIF</dt><dd className="col-7">{audit.ente?.rif}</dd>
                <dt className="col-5">Tipo</dt><dd className="col-7">{audit.tipo?.nameType}</dd>
                <dt className="col-5">Estado</dt><dd className="col-7"><StatusBadge status={audit.status} /></dd>
                <dt className="col-5">Inicio</dt><dd className="col-7">{formatDate(audit.startDate)}</dd>
                <dt className="col-5">Cierre</dt><dd className="col-7">{formatDate(audit.endDate)}</dd>
                <dt className="col-5">Creado</dt><dd className="col-7">{formatDateTime(audit.createdAt)}</dd>
              </dl>
            </div>
          </div>

          {can('expedientes', 'update') && (
            <div className="col-12 col-xl-6">
              <form className="card-cet p-3" onSubmit={handleUpdate}>
                <h6 className="section-title mb-3">Actualizar expediente</h6>
                <Row className="g-3">
                  <Col xs={12}>
                    <Form.Group controlId="detailStatus">
                      <Form.Label>Estado</Form.Label>
                      <Form.Select name="status" value={form.status} onChange={handleFormChange}>
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>{status.replace('_', ' ')}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col xs={12} md={6}>
                    <Form.Group controlId="detailStart">
                      <Form.Label>Fecha de inicio</Form.Label>
                      <Form.Control type="date" name="startDate" value={form.startDate} onChange={handleFormChange} />
                    </Form.Group>
                  </Col>
                  <Col xs={12} md={6}>
                    <Form.Group controlId="detailEnd">
                      <Form.Label>Fecha de cierre</Form.Label>
                      <Form.Control type="date" name="endDate" value={form.endDate} onChange={handleFormChange} />
                    </Form.Group>
                  </Col>
                  <Col xs={12}>
                    <Button type="submit" variant="primary" disabled={busy}>
                      {busy ? 'Guardando...' : 'Guardar cambios'}
                    </Button>
                  </Col>
                </Row>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'equipo' && (
        <div className="card-cet">
          {canManageTeam && (
            <div className="card-header-cet">
              <form className="d-flex gap-2 flex-wrap align-items-center" onSubmit={handleAddMember}>
                <Form.Select
                  size="sm"
                  style={{ maxWidth: 280 }}
                  value={teamForm.idUser}
                  onChange={(event) => setTeamForm((current) => ({ ...current, idUser: event.target.value }))}
                >
                  <option value="">Seleccione un usuario</option>
                  {users.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.ci})
                    </option>
                  ))}
                </Form.Select>
                <Form.Select
                  size="sm"
                  style={{ maxWidth: 180 }}
                  value={teamForm.rol}
                  onChange={(event) => setTeamForm((current) => ({ ...current, rol: event.target.value }))}
                >
                  {AUDITORIA_ROLES.map((role) => (
                    <option key={role} value={role}>{auditRoleLabel(role)}</option>
                  ))}
                </Form.Select>
                <Button type="submit" size="sm" variant="primary" disabled={busy}>
                  Agregar
                </Button>
              </form>
            </div>
          )}
          <div className="table-responsive">
            <table className="table table-cet align-middle">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Cédula</th>
                  <th>Rol en la auditoría</th>
                  <th>Asignado</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {team.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">Sin equipo asignado</td>
                  </tr>
                )}
                {team.map((member) => (
                  <tr key={member.id}>
                    <td>{member.usuario?.name}</td>
                    <td>{member.usuario?.ci}</td>
                    <td>{auditRoleLabel(member.rol)}</td>
                    <td>{formatDate(member.createdAt)}</td>
                    <td className="text-end">
                      {canManageTeam && (
                        <Button size="sm" variant="outline-danger" title="Quitar" onClick={() => setRemoveTarget(member)}>
                          <i className="bx bx-user-minus"></i>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'solicitudes' && (
        <div className="card-cet">
          <div className="card-header-cet">
            <h6 className="section-title">Solicitudes del expediente</h6>
            <Link to={`/solicitudes?auditId=${audit.id}`} className="btn btn-sm btn-outline-primary">
              Gestionar solicitudes
            </Link>
          </div>
          <div className="table-responsive">
            <table className="table table-cet align-middle">
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Creada</th>
                  <th>Vence</th>
                  <th>Detalles</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {solicitudes.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">Sin solicitudes registradas</td>
                  </tr>
                )}
                {solicitudes.map((solicitud) => (
                  <tr key={solicitud.id}>
                    <td>{solicitud.id}</td>
                    <td>{formatDateTime(solicitud.createdAt)}</td>
                    <td>{formatDate(solicitud.dueDate)}</td>
                    <td>{solicitud.detalles?.length ?? 0}</td>
                    <td><StatusBadge status={solicitud.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'cedulas' && (
        <div className="card-cet">
          <div className="card-header-cet">
            <h6 className="section-title">Cédulas del expediente</h6>
            <Link to={`/cedulas?auditId=${audit.id}`} className="btn btn-sm btn-outline-primary">
              Gestionar cédulas
            </Link>
          </div>
          <div className="table-responsive">
            <table className="table table-cet align-middle">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>PDF</th>
                  <th>Creada</th>
                </tr>
              </thead>
              <tbody>
                {cedulas.length === 0 && (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-4">Sin cédulas registradas</td>
                  </tr>
                )}
                {cedulas.map((cedula) => (
                  <tr key={cedula.id}>
                    <td>{cedula.code}</td>
                    <td>{cedula.description || '—'}</td>
                    <td>{cedula.pdfPath || '—'}</td>
                    <td>{formatDate(cedula.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(removeTarget)}
        title="Quitar del equipo"
        message={`¿Confirma que desea quitar a ${removeTarget?.usuario?.name || ''} de este expediente?`}
        confirmLabel="Quitar"
        busy={busy}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={handleRemoveMember}
      />

      <ConfirmModal
        show={deleteExpediente}
        title="Eliminar expediente"
        message="¿Confirma que desea eliminar este expediente? Si tiene solicitudes o cédulas no se podrá eliminar."
        busy={busy}
        onCancel={() => setDeleteExpediente(false)}
        onConfirm={handleDeleteExpediente}
      />
    </>
  )
}
