import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmPasswordModal from '../../components/ConfirmPasswordModal.jsx'
import Loading from '../../components/Loading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import useResource from '../../hooks/useResource.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { createAuditoria, deleteAuditoria, listAuditorias, listMyAuditorias } from '../../api/auditorias.js'
import { listEntes } from '../../api/entes.js'
import { listAuditoriaTypes } from '../../api/types.js'
import { listUserOptions } from '../../api/users.js'
import { auditRoleLabel, formatDate } from '../../utils/format.js'
import { GLOBAL_AUDIT_ROLES } from '../../utils/permissions.js'

const EMPTY_FORM = {
  auditNumber: '',
  entityId: '',
  typeId: '',
  startDate: '',
  status: 'EN_CURSO',
}

const EMPTY_TEAM_FORM = { idUser: '', rol: 'COORDINADOR' }
const AUDITORIA_ROLES = ['COORDINADOR', 'AUDITOR', 'ASISTENTE', 'SUPERVISOR']
const STATUS_OPTIONS = ['EN_CURSO', 'CERRADA', 'SUSPENDIDA']

export default function ExpedientesPage () {
  const { user, can } = useAuth()
  const isGlobal = GLOBAL_AUDIT_ROLES.includes(user?.rol)
  const [entes, setEntes] = useState([])
  const [types, setTypes] = useState([])
  const [users, setUsers] = useState([])
  const [filters, setFilters] = useState({ status: '', entityId: '', typeId: '' })
  const { data, loading, reload } = useResource(
    () => (isGlobal ? listAuditorias(filters) : listMyAuditorias(filters)),
    [filters, isGlobal],
    { onError: (error) => toast.error(error.message || 'No se pudieron cargar los expedientes') },
  )
  const rows = data || []
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [team, setTeam] = useState([])
  const [teamForm, setTeamForm] = useState(EMPTY_TEAM_FORM)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    Promise.all([listEntes(), listAuditoriaTypes(), listUserOptions()])
      .then(([enteRows, typeRows, userRows]) => {
        setEntes(enteRows)
        setTypes(typeRows)
        setUsers(userRows)
      })
      .catch((error) => toast.error(error.message || 'No se pudieron cargar los catálogos'))
  }, [])

  const handleFilter = (event) => {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setTeam([])
    setTeamForm(EMPTY_TEAM_FORM)
    setShowCreate(true)
  }

  const closeCreate = () => {
    setShowCreate(false)
    setTeam([])
    setTeamForm(EMPTY_TEAM_FORM)
  }

  const handleAddTeamMember = () => {
    if (!teamForm.idUser) {
      toast.warning('Seleccione un usuario para asignar')
      return
    }

    const idUser = Number(teamForm.idUser)

    if (team.some((member) => member.idUser === idUser)) {
      toast.warning('Ese usuario ya está en el equipo')
      return
    }

    setTeam((current) => [...current, { idUser, rol: teamForm.rol }])
    setTeamForm((current) => ({ ...current, idUser: '' }))
  }

  const handleRemoveTeamMember = (idUser) => {
    setTeam((current) => current.filter((member) => member.idUser !== idUser))
  }

  const userLabel = (idUser) => {
    const found = users.find((item) => item.id === idUser)
    return found ? `${found.name} (${found.ci})` : `Usuario ${idUser}`
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.auditNumber || !form.entityId || !form.typeId) {
      toast.warning('El número, el ente y el tipo son obligatorios')
      return
    }

    setBusy(true)
    try {
      await createAuditoria({
        auditNumber: Number(form.auditNumber),
        entityId: Number(form.entityId),
        typeId: Number(form.typeId),
        startDate: form.startDate || undefined,
        status: form.status,
        team,
      })
      toast.success('Expediente creado correctamente')
      closeCreate()
      await reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo crear el expediente')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (password) => {
    setDeleteError('')
    setBusy(true)
    try {
      await deleteAuditoria(deleteTarget.id, password)
      toast.success('Expediente eliminado correctamente')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      setDeleteError(error.message || 'No se pudo eliminar el expediente')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    {
      header: 'Número',
      value: (row) => row.auditNumber,
      render: (row) => <Link to={`/expedientes/${row.id}`}>{row.auditNumber}</Link>,
    },
    { header: 'Ente', value: (row) => row.ente?.name || '', render: (row) => row.ente?.name || '—' },
    { header: 'Tipo', value: (row) => row.tipo?.nameType || '', render: (row) => row.tipo?.nameType || '—' },
    { header: 'Inicio', value: (row) => row.startDate || '', render: (row) => formatDate(row.startDate) },
    { header: 'Cierre', value: (row) => row.endDate || '', render: (row) => formatDate(row.endDate) },
    { header: 'Estado', value: (row) => row.status, render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Acciones',
      className: 'text-end',
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end">
          <Link to={`/expedientes/${row.id}`} className="btn btn-sm btn-outline-primary" title="Ver detalle">
            <i className="bx bx-show"></i>
          </Link>
          {can('expedientes', 'delete') && (
            <Button
              size="sm"
              variant="outline-danger"
              title="Eliminar"
              onClick={() => {
                setDeleteError('')
                setDeleteTarget(row)
              }}
            >
              <i className="bx bx-trash"></i>
            </Button>
          )}
        </div>
      ),
    },
  ]

  if (loading) return <Loading />

  return (
    <>
      <PageHeader
        title="Expedientes"
        subtitle={isGlobal ? 'Auditorías registradas y su estado' : 'Expedientes donde estás asignado'}
      >
        {can('expedientes', 'create') && (
          <Button variant="primary" onClick={openCreate}>
            <i className="bx bx-plus me-1"></i>Nuevo expediente
          </Button>
        )}
      </PageHeader>

      <div className="card-cet p-3 mb-3">
        <Row className="g-2 align-items-end">
          <Col xs={12} md={3}>
            <Form.Label className="mb-1">Estado</Form.Label>
            <Form.Select name="status" value={filters.status} onChange={handleFilter}>
              <option value="">Todos</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12} md={4}>
            <Form.Label className="mb-1">Ente</Form.Label>
            <Form.Select name="entityId" value={filters.entityId} onChange={handleFilter}>
              <option value="">Todos</option>
              {entes.map((ente) => (
                <option key={ente.id} value={ente.id}>{ente.name}</option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12} md={4}>
            <Form.Label className="mb-1">Tipo</Form.Label>
            <Form.Select name="typeId" value={filters.typeId} onChange={handleFilter}>
              <option value="">Todos</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>{type.nameType}</option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={12} md={1} className="text-end">
            <Button
              variant="outline-secondary"
              className="w-100"
              title="Limpiar filtros"
              onClick={() => setFilters({ status: '', entityId: '', typeId: '' })}
            >
              <i className="bx bx-x"></i>
            </Button>
          </Col>
        </Row>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        searchPlaceholder="Buscar por número, ente o tipo"
        emptyMessage={isGlobal ? 'No hay expedientes que coincidan con los filtros.' : 'No tienes expedientes asignados que coincidan con los filtros.'}
      />

      <FormModal
        show={showCreate}
        title="Nuevo expediente"
        onHide={closeCreate}
        onSubmit={handleSubmit}
        busy={busy}
        submitLabel="Crear expediente"
      >
        <Row className="g-3">
          <Col xs={12} md={4}>
            <Form.Group controlId="auditNumber">
              <Form.Label>Número de auditoría</Form.Label>
              <Form.Control type="number" min={1} name="auditNumber" value={form.auditNumber} onChange={handleChange} required />
            </Form.Group>
          </Col>
          <Col xs={12} md={4}>
            <Form.Group controlId="auditEnte">
              <Form.Label>Ente</Form.Label>
              <Form.Select name="entityId" value={form.entityId} onChange={handleChange} required>
                <option value="">Seleccione un ente</option>
                {entes.map((ente) => (
                  <option key={ente.id} value={ente.id}>{ente.name}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={12} md={4}>
            <Form.Group controlId="auditType">
              <Form.Label>Tipo</Form.Label>
              <Form.Select name="typeId" value={form.typeId} onChange={handleChange} required>
                <option value="">Seleccione un tipo</option>
                {types.map((type) => (
                  <option key={type.id} value={type.id}>{type.nameType}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={12} md={6}>
            <Form.Group controlId="auditStart">
              <Form.Label>Fecha de inicio</Form.Label>
              <Form.Control type="date" name="startDate" value={form.startDate} onChange={handleChange} />
            </Form.Group>
          </Col>
          <Col xs={12} md={6}>
            <Form.Group controlId="auditStatus">
              <Form.Label>Estado</Form.Label>
              <Form.Select name="status" value={form.status} onChange={handleChange}>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>

          <Col xs={12}>
            <hr className="my-1" />
            <h6 className="section-title mb-1">Equipo de auditoría</h6>
            <p className="text-muted small mb-2">
              Asigne coordinador, auditores, asistentes o supervisores. Recibirán una notificación al crear el expediente.
            </p>
          </Col>
          <Col xs={12} md={5}>
            <Form.Select
              aria-label="Usuario a asignar"
              value={teamForm.idUser}
              onChange={(event) => setTeamForm((current) => ({ ...current, idUser: event.target.value }))}
            >
              <option value="">Seleccione un usuario</option>
              {users
                .filter((candidate) => !team.some((member) => member.idUser === candidate.id))
                .map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} ({candidate.ci})
                  </option>
                ))}
            </Form.Select>
          </Col>
          <Col xs={7} md={4}>
            <Form.Select
              aria-label="Rol en la auditoría"
              value={teamForm.rol}
              onChange={(event) => setTeamForm((current) => ({ ...current, rol: event.target.value }))}
            >
              {AUDITORIA_ROLES.map((role) => (
                <option key={role} value={role}>{auditRoleLabel(role)}</option>
              ))}
            </Form.Select>
          </Col>
          <Col xs={5} md={3}>
            <Button type="button" variant="outline-primary" className="w-100" onClick={handleAddTeamMember}>
              <i className="bx bx-user-plus me-1"></i>Agregar
            </Button>
          </Col>

          {team.length > 0 && (
            <Col xs={12}>
              <ul className="list-group">
                {team.map((member) => (
                  <li key={member.idUser} className="list-group-item d-flex align-items-center justify-content-between py-2">
                    <span>
                      <span className="fw-medium">{userLabel(member.idUser)}</span>
                      <span className="badge bg-label-primary ms-2">{auditRoleLabel(member.rol)}</span>
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-danger"
                      title="Quitar"
                      onClick={() => handleRemoveTeamMember(member.idUser)}
                    >
                      <i className="bx bx-x"></i>
                    </Button>
                  </li>
                ))}
              </ul>
            </Col>
          )}

          {!GLOBAL_AUDIT_ROLES.includes(user?.rol) && (
            <Col xs={12}>
              <p className="text-muted small mb-0">
                Como creador, quedarás asignado automáticamente como Coordinador si no te incluyes en el equipo.
              </p>
            </Col>
          )}
        </Row>
      </FormModal>

      <ConfirmPasswordModal
        show={Boolean(deleteTarget)}
        title="Eliminar expediente"
        message={`¿Confirma que desea eliminar el expediente ${deleteTarget?.auditNumber || ''}? También se eliminarán sus solicitudes, cédulas, formatos y notificaciones. Esta acción es irreversible.`}
        busy={busy}
        error={deleteError}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError('')
        }}
        onConfirm={handleDelete}
      />
    </>
  )
}
