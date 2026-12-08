import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import Loading from '../../components/Loading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import ConfirmPasswordModal from '../../components/ConfirmPasswordModal.jsx'
import useResource from '../../hooks/useResource.js'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  addTeamMember,
  deleteAuditoria,
  getAuditoria,
  listTeam,
  removeTeamMember,
  updateAuditoria,
} from '../../api/auditorias.js'
import { listSolicitudes } from '../../api/solicitudes.js'
import { downloadCedula, listCedulas } from '../../api/cedulas.js'
import { listUsers } from '../../api/users.js'
import { listPlantillas } from '../../api/plantillas.js'
import { createFormato, deleteFormato, downloadFormato, listFormatos } from '../../api/formatos.js'
import { GLOBAL_AUDIT_ROLES, canAccess } from '../../utils/permissions.js'
import { auditRoleLabel, formatDate, formatDateTime, toDateInput } from '../../utils/format.js'
import { validateUploadFile } from '../../utils/files.js'
import { useNotifications } from '../../context/NotificationContext.jsx'

const TABS = [
  { key: 'datos', label: 'Datos' },
  { key: 'equipo', label: 'Equipo' },
  { key: 'solicitudes', label: 'Solicitudes' },
  { key: 'cedulas', label: 'Cédulas' },
  { key: 'formatos', label: 'Formatos' },
]

const EMPTY_FORMAT_FORM = { templateId: '', name: '', description: '' }

const STATUS_OPTIONS = ['EN_CURSO', 'CERRADA', 'SUSPENDIDA']
const AUDITORIA_ROLES = ['COORDINADOR', 'AUDITOR', 'ASISTENTE', 'SUPERVISOR']

export default function ExpedienteDetallePage () {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, can } = useAuth()
  const { markAuditRead } = useNotifications()
  const auditId = Number(id)
  const [tab, setTab] = useState('datos')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ status: 'EN_CURSO', startDate: '', endDate: '' })
  const [teamForm, setTeamForm] = useState({ idUser: '', rol: 'AUDITOR' })
  const [formatForm, setFormatForm] = useState(EMPTY_FORMAT_FORM)
  const [formatFile, setFormatFile] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [deleteFormatTarget, setDeleteFormatTarget] = useState(null)
  const [deleteExpediente, setDeleteExpediente] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const notificationsMarked = useRef(false)

  const canManageTeam = canAccess(user?.rol, 'expedientes', 'team')

  const { data, loading, error, reload } = useResource(
    () => Promise.all([
      getAuditoria(auditId),
      listTeam(auditId),
      listSolicitudes({ auditId }),
      listCedulas({ auditId }),
      listFormatos({ auditId }),
      listPlantillas(),
      canManageTeam ? listUsers() : Promise.resolve([]),
    ]).then(([audit, teamRows, solicitudRows, cedulaRows, formatoRows, plantillaRows, userRows]) => ({
      audit,
      team: teamRows,
      solicitudes: solicitudRows,
      cedulas: cedulaRows,
      formatos: formatoRows,
      plantillas: plantillaRows,
      users: userRows,
    })),
    [auditId, canManageTeam],
    {
      onError: (requestError) => {
        if (requestError.status !== 403) {
          toast.error(requestError.message || 'No se pudo cargar el expediente')
        }
      },
    },
  )

  const audit = data?.audit || null
  const team = data?.team || []
  const solicitudes = data?.solicitudes || []
  const cedulas = data?.cedulas || []
  const formatos = data?.formatos || []
  const users = data?.users || []
  const availablePlantillas = (data?.plantillas || []).filter((plantilla) => plantilla.typeId === audit?.typeId)

  useEffect(() => {
    if (!audit) return
    setForm({
      status: audit.status,
      startDate: toDateInput(audit.startDate),
      endDate: toDateInput(audit.endDate),
    })
  }, [audit])

  useEffect(() => {
    if (!audit || notificationsMarked.current) return
    notificationsMarked.current = true
    markAuditRead(auditId)
  }, [audit, auditId, markAuditRead])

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

  const handleDeleteExpediente = async (password) => {
    setDeleteError('')
    setBusy(true)
    try {
      await deleteAuditoria(auditId, password)
      toast.success('Expediente eliminado correctamente')
      navigate('/expedientes', { replace: true })
    } catch (error) {
      setDeleteError(error.message || 'No se pudo eliminar el expediente')
    } finally {
      setBusy(false)
    }
  }

  const handleFormatChange = (event) => {
    const { name, value } = event.target
    setFormatForm((current) => ({ ...current, [name]: value }))
  }

  const handleTemplateChange = (event) => {
    const templateId = event.target.value
    const plantilla = availablePlantillas.find((item) => String(item.id) === templateId)

    setFormatForm((current) => ({
      ...current,
      templateId,
      name: current.name || plantilla?.name || '',
    }))
  }

  const handleCreateFormato = async (event) => {
    event.preventDefault()

    if (!formatForm.name.trim() || !formatFile) {
      toast.warning('El nombre y el archivo son obligatorios')
      return
    }

    const fileError = validateUploadFile(formatFile)
    if (fileError) {
      toast.warning(fileError)
      return
    }

    const formData = new FormData()
    formData.append('auditId', String(auditId))
    if (formatForm.templateId) formData.append('templateId', formatForm.templateId)
    formData.append('name', formatForm.name.trim())
    if (formatForm.description.trim()) formData.append('description', formatForm.description.trim())
    formData.append('file', formatFile)

    setBusy(true)
    try {
      await createFormato(formData)
      toast.success('Formato cargado correctamente')
      setFormatForm(EMPTY_FORMAT_FORM)
      setFormatFile(null)
      await reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo cargar el formato')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteFormato = async () => {
    setBusy(true)
    try {
      await deleteFormato(deleteFormatTarget.id)
      toast.success('Formato eliminado correctamente')
      setDeleteFormatTarget(null)
      await reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar el formato')
    } finally {
      setBusy(false)
    }
  }

  const handleDownloadFormato = async (formato) => {
    try {
      await downloadFormato(formato.id, formato.originalName)
    } catch (error) {
      toast.error(error.message || 'No se pudo descargar el formato')
    }
  }

  const handleDownloadCedula = async (cedula) => {
    try {
      await downloadCedula(cedula.id, cedula.originalName || `cedula-${cedula.code}`)
    } catch (error) {
      toast.error(error.message || 'No se pudo descargar la cédula')
    }
  }

  const canDeleteFormato = (formato) => (
    GLOBAL_AUDIT_ROLES.includes(user?.rol) || formato.uploadedById === user?.id
  )

  if (loading) return <Loading />

  if (error?.status === 403) {
    return <Navigate to="/403" replace />
  }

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
          <Button
            variant="outline-danger"
            onClick={() => {
              setDeleteError('')
              setDeleteExpediente(true)
            }}
          >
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
                  <th>Archivo</th>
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
                    <td>
                      {cedula.fileName ? (
                        <Button size="sm" variant="outline-primary" onClick={() => handleDownloadCedula(cedula)}>
                          <i className="bx bx-download me-1"></i>{cedula.originalName || 'Descargar'}
                        </Button>
                      ) : (cedula.pdfPath || '—')}
                    </td>
                    <td>{formatDate(cedula.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'formatos' && (
        <div className="row g-3">
          {can('formatos', 'create') && (
            <div className="col-12 col-xl-4">
              <form className="card-cet p-3" onSubmit={handleCreateFormato}>
                <h6 className="section-title mb-3">Cargar formato</h6>
                <Row className="g-3">
                  <Col xs={12}>
                    <Form.Group controlId="formatoTemplate">
                      <Form.Label>Plantilla base (opcional)</Form.Label>
                      <Form.Select name="templateId" value={formatForm.templateId} onChange={handleTemplateChange}>
                        <option value="">Sin plantilla</option>
                        {availablePlantillas.map((plantilla) => (
                          <option key={plantilla.id} value={plantilla.id}>{plantilla.name}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col xs={12}>
                    <Form.Group controlId="formatoName">
                      <Form.Label>Nombre</Form.Label>
                      <Form.Control name="name" value={formatForm.name} onChange={handleFormatChange} maxLength={150} required />
                    </Form.Group>
                  </Col>
                  <Col xs={12}>
                    <Form.Group controlId="formatoDescription">
                      <Form.Label>Descripción</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={2}
                        name="description"
                        value={formatForm.description}
                        onChange={handleFormatChange}
                        maxLength={500}
                      />
                    </Form.Group>
                  </Col>
                  <Col xs={12}>
                    <Form.Group controlId="formatoFile">
                      <Form.Label>Archivo</Form.Label>
                      <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx"
                        onChange={(event) => setFormatFile(event.target.files?.[0] || null)}
                        required
                      />
                      <Form.Text>PDF, Word o Excel. Máximo 10 MB.</Form.Text>
                    </Form.Group>
                  </Col>
                  <Col xs={12}>
                    <Button type="submit" variant="primary" className="w-100" disabled={busy}>
                      <i className="bx bx-upload me-1"></i>{busy ? 'Cargando...' : 'Cargar formato'}
                    </Button>
                  </Col>
                </Row>
              </form>
            </div>
          )}

          <div className={can('formatos', 'create') ? 'col-12 col-xl-8' : 'col-12'}>
            <div className="card-cet">
              <div className="card-header-cet">
                <h6 className="section-title mb-0">Formatos del expediente</h6>
              </div>
              <div className="table-responsive">
                <table className="table table-cet align-middle">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Plantilla</th>
                      <th>Archivo</th>
                      <th>Subido por</th>
                      <th>Creado</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formatos.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center text-muted py-4">Sin formatos cargados</td>
                      </tr>
                    )}
                    {formatos.map((formato) => (
                      <tr key={formato.id}>
                        <td>
                          <span className="fw-medium">{formato.name}</span>
                          {formato.description && <div className="small text-muted">{formato.description}</div>}
                        </td>
                        <td>{formato.plantilla?.name || '—'}</td>
                        <td>
                          <Button size="sm" variant="outline-primary" onClick={() => handleDownloadFormato(formato)}>
                            <i className="bx bx-download me-1"></i>{formato.originalName || 'Descargar'}
                          </Button>
                        </td>
                        <td>{formato.uploadedBy?.name || '—'}</td>
                        <td>{formatDate(formato.createdAt)}</td>
                        <td className="text-end">
                          {canDeleteFormato(formato) && (
                            <Button size="sm" variant="outline-danger" title="Eliminar" onClick={() => setDeleteFormatTarget(formato)}>
                              <i className="bx bx-trash"></i>
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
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

      <ConfirmPasswordModal
        show={deleteExpediente}
        title="Eliminar expediente"
        message="¿Confirma que desea eliminar este expediente? También se eliminarán sus solicitudes, cédulas, formatos y notificaciones. Esta acción es irreversible."
        busy={busy}
        error={deleteError}
        onCancel={() => {
          setDeleteExpediente(false)
          setDeleteError('')
        }}
        onConfirm={handleDeleteExpediente}
      />

      <ConfirmModal
        show={Boolean(deleteFormatTarget)}
        title="Eliminar formato"
        message={`¿Confirma que desea eliminar el formato ${deleteFormatTarget?.name || ''}?`}
        busy={busy}
        onCancel={() => setDeleteFormatTarget(null)}
        onConfirm={handleDeleteFormato}
      />
    </>
  )
}
