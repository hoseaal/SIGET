import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Loading from '../../components/Loading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { createAuditoria, deleteAuditoria, listAuditorias } from '../../api/auditorias.js'
import { listEntes } from '../../api/entes.js'
import { listAuditoriaTypes } from '../../api/types.js'
import { formatDate } from '../../utils/format.js'

const EMPTY_FORM = {
  auditNumber: '',
  entityId: '',
  typeId: '',
  startDate: '',
  status: 'EN_CURSO',
}

const STATUS_OPTIONS = ['EN_CURSO', 'CERRADA', 'SUSPENDIDA']

export default function ExpedientesPage () {
  const { can } = useAuth()
  const [rows, setRows] = useState([])
  const [entes, setEntes] = useState([])
  const [types, setTypes] = useState([])
  const [filters, setFilters] = useState({ status: '', entityId: '', typeId: '' })
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const loadAuditorias = useCallback(async () => {
    try {
      setRows(await listAuditorias(filters))
    } catch (error) {
      toast.error(error.message || 'No se pudieron cargar los expedientes')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { loadAuditorias() }, [loadAuditorias])

  useEffect(() => {
    Promise.all([listEntes(), listAuditoriaTypes()])
      .then(([enteRows, typeRows]) => {
        setEntes(enteRows)
        setTypes(typeRows)
      })
      .catch((error) => toast.error(error.message || 'No se pudieron cargar los catálogos'))
  }, [])

  const handleFilter = (event) => {
    const { name, value } = event.target
    setLoading(true)
    setFilters((current) => ({ ...current, [name]: value }))
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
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
      })
      toast.success('Expediente creado correctamente')
      setShowCreate(false)
      setForm(EMPTY_FORM)
      await loadAuditorias()
    } catch (error) {
      toast.error(error.message || 'No se pudo crear el expediente')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await deleteAuditoria(deleteTarget.id)
      toast.success('Expediente eliminado correctamente')
      setDeleteTarget(null)
      await loadAuditorias()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar el expediente')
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
            <Button size="sm" variant="outline-danger" title="Eliminar" onClick={() => setDeleteTarget(row)}>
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
      <PageHeader title="Expedientes" subtitle="Auditorías registradas y su estado">
        {can('expedientes', 'create') && (
          <Button variant="primary" onClick={() => { setForm(EMPTY_FORM); setShowCreate(true) }}>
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
              onClick={() => { setLoading(true); setFilters({ status: '', entityId: '', typeId: '' }) }}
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
        emptyMessage="No hay expedientes que coincidan con los filtros."
      />

      <FormModal
        show={showCreate}
        title="Nuevo expediente"
        onHide={() => setShowCreate(false)}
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
        </Row>
      </FormModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Eliminar expediente"
        message={`¿Confirma que desea eliminar el expediente ${deleteTarget?.auditNumber || ''}? Si tiene solicitudes o cédulas no se podrá eliminar.`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  )
}
