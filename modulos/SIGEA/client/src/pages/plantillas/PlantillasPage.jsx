import { useEffect, useState } from 'react'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Loading from '../../components/Loading.jsx'
import useResource from '../../hooks/useResource.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { listAuditoriaTypes } from '../../api/types.js'
import {
  createPlantilla,
  deletePlantilla,
  downloadPlantilla,
  listPlantillas,
} from '../../api/plantillas.js'
import { formatDate } from '../../utils/format.js'
import { validateUploadFile } from '../../utils/files.js'

const EMPTY_FORM = { typeId: '', name: '', description: '' }

export default function PlantillasPage () {
  const { can } = useAuth()
  const canManage = can('plantillas', 'manage')
  const [types, setTypes] = useState([])
  const [typeFilter, setTypeFilter] = useState('')
  const { data, loading, reload } = useResource(
    () => listPlantillas(typeFilter ? { typeId: typeFilter } : {}),
    [typeFilter],
    { onError: (error) => toast.error(error.message || 'No se pudieron cargar las plantillas') },
  )
  const rows = data || []
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    listAuditoriaTypes()
      .then(setTypes)
      .catch((error) => toast.error(error.message || 'No se pudieron cargar los tipos de auditoría'))
  }, [])

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setFile(null)
    setShowCreate(true)
  }

  const closeCreate = () => {
    setShowCreate(false)
    setForm(EMPTY_FORM)
    setFile(null)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.typeId || !form.name.trim() || !file) {
      toast.warning('El tipo, el nombre y el archivo son obligatorios')
      return
    }

    const fileError = validateUploadFile(file)
    if (fileError) {
      toast.warning(fileError)
      return
    }

    const formData = new FormData()
    formData.append('typeId', form.typeId)
    formData.append('name', form.name.trim())
    if (form.description.trim()) formData.append('description', form.description.trim())
    formData.append('file', file)

    setBusy(true)
    try {
      await createPlantilla(formData)
      toast.success('Plantilla cargada correctamente')
      closeCreate()
      await reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo cargar la plantilla')
    } finally {
      setBusy(false)
    }
  }

  const handleDownload = async (row) => {
    try {
      await downloadPlantilla(row.id, row.originalName)
    } catch (error) {
      toast.error(error.message || 'No se pudo descargar la plantilla')
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await deletePlantilla(deleteTarget.id)
      toast.success('Plantilla eliminada correctamente')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar la plantilla')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { header: 'Tipo', value: (row) => row.tipo?.nameType || '', render: (row) => row.tipo?.nameType || '—' },
    { header: 'Nombre', value: (row) => row.name, render: (row) => <span className="fw-medium">{row.name}</span> },
    { header: 'Descripción', value: (row) => row.description || '', render: (row) => row.description || '—' },
    {
      header: 'Archivo',
      value: (row) => row.originalName,
      render: (row) => (
        <Button size="sm" variant="outline-primary" onClick={() => handleDownload(row)}>
          <i className="bx bx-download me-1"></i>Descargar
        </Button>
      ),
    },
    { header: 'Subido por', value: (row) => row.uploadedBy?.name || '', render: (row) => row.uploadedBy?.name || '—' },
    { header: 'Creada', value: (row) => row.createdAt, render: (row) => formatDate(row.createdAt) },
    {
      header: 'Acciones',
      className: 'text-end',
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end">
          {canManage && (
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
      <PageHeader title="Plantillas" subtitle="Formatos base disponibles por tipo de auditoría">
        {canManage && (
          <Button variant="primary" onClick={openCreate}>
            <i className="bx bx-upload me-1"></i>Subir plantilla
          </Button>
        )}
      </PageHeader>

      <div className="card-cet p-3 mb-3">
        <Row className="g-2 align-items-end">
          <Col xs={12} md={5}>
            <Form.Label className="mb-1">Tipo de auditoría</Form.Label>
            <Form.Select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="">Todos</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>{type.nameType}</option>
              ))}
            </Form.Select>
          </Col>
        </Row>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        searchPlaceholder="Buscar por tipo, nombre o descripción"
        emptyMessage="No hay plantillas registradas."
      />

      <FormModal
        show={showCreate}
        title="Subir plantilla"
        onHide={closeCreate}
        onSubmit={handleSubmit}
        busy={busy}
        submitLabel="Subir plantilla"
      >
        <Row className="g-3">
          <Col xs={12}>
            <Form.Group controlId="plantillaType">
              <Form.Label>Tipo de auditoría</Form.Label>
              <Form.Select name="typeId" value={form.typeId} onChange={handleChange} required>
                <option value="">Seleccione un tipo</option>
                {types.map((type) => (
                  <option key={type.id} value={type.id}>{type.nameType}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="plantillaName">
              <Form.Label>Nombre</Form.Label>
              <Form.Control name="name" value={form.name} onChange={handleChange} maxLength={150} required />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="plantillaDescription">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="description"
                value={form.description}
                onChange={handleChange}
                maxLength={500}
              />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="plantillaFile">
              <Form.Label>Archivo</Form.Label>
              <Form.Control
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
                required
              />
              <Form.Text>PDF, Word o Excel. Máximo 10 MB.</Form.Text>
            </Form.Group>
          </Col>
        </Row>
      </FormModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Eliminar plantilla"
        message={`¿Confirma que desea eliminar la plantilla ${deleteTarget?.name || ''}?`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  )
}
