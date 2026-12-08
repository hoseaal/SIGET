import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Loading from '../../components/Loading.jsx'
import useResource from '../../hooks/useResource.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { createCedula, deleteCedula, downloadCedula, listCedulas, updateCedula } from '../../api/cedulas.js'
import { listAuditorias, listMyAuditorias } from '../../api/auditorias.js'
import { GLOBAL_AUDIT_ROLES } from '../../utils/permissions.js'
import { formatDate } from '../../utils/format.js'
import { validateUploadFile } from '../../utils/files.js'

const EMPTY_FORM = { auditId: '', code: '', description: '' }

export default function CedulasPage () {
  const { can, user } = useAuth()
  const isGlobal = GLOBAL_AUDIT_ROLES.includes(user?.rol)
  const [searchParams, setSearchParams] = useSearchParams()
  const auditFilter = searchParams.get('auditId') || ''
  const { data, loading, reload } = useResource(
    () => Promise.all([
      listCedulas(auditFilter ? { auditId: auditFilter } : {}),
      isGlobal ? listAuditorias() : listMyAuditorias(),
    ]).then(([cedulaRows, auditoriaRows]) => ({ cedulas: cedulaRows, auditorias: auditoriaRows })),
    [auditFilter, isGlobal],
    { onError: (error) => toast.error(error.message || 'No se pudieron cargar las cédulas') },
  )
  const rows = data?.cedulas || []
  const auditorias = data?.auditorias || []
  const [mode, setMode] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const refresh = reload

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, auditId: auditFilter || '' })
    setFile(null)
    setEditing(null)
    setMode('create')
  }

  const openEdit = (row) => {
    setForm({
      auditId: String(row.auditId),
      code: row.code ?? '',
      description: row.description ?? '',
    })
    setFile(null)
    setEditing(row)
    setMode('edit')
  }

  const closeModal = () => {
    setMode(null)
    setEditing(null)
    setFile(null)
    setBusy(false)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.auditId || !form.code.trim()) {
      toast.warning('El expediente y el código son obligatorios')
      return
    }

    if (mode === 'create' && !file) {
      toast.warning('Debe adjuntar un archivo PDF, Word o Excel')
      return
    }

    if (file) {
      const fileError = validateUploadFile(file)
      if (fileError) {
        toast.warning(fileError)
        return
      }
    }

    const formData = new FormData()
    formData.append('auditId', form.auditId)
    formData.append('code', form.code.trim())
    if (form.description.trim()) formData.append('description', form.description.trim())
    if (file) formData.append('file', file)

    setBusy(true)
    try {
      if (mode === 'create') {
        await createCedula(formData)
        toast.success('Cédula creada correctamente')
      } else {
        await updateCedula(editing.id, formData)
        toast.success('Cédula actualizada correctamente')
      }

      closeModal()
      await refresh()
    } catch (error) {
      toast.error(error.message || 'No se pudo guardar la cédula')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await deleteCedula(deleteTarget.id)
      toast.success('Cédula eliminada correctamente')
      setDeleteTarget(null)
      await refresh()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar la cédula')
    } finally {
      setBusy(false)
    }
  }

  const handleDownload = async (row) => {
    try {
      await downloadCedula(row.id, row.originalName || `cedula-${row.code}`)
    } catch (error) {
      toast.error(error.message || 'No se pudo descargar la cédula')
    }
  }

  const columns = [
    {
      header: 'Expediente',
      value: (row) => `${row.auditoria?.auditNumber} ${row.auditoria?.ente?.name || ''}`,
      render: (row) => (
        <div>
          <span className="fw-semibold">{row.auditoria?.auditNumber}</span>
          <div className="small text-muted">{row.auditoria?.ente?.name}</div>
        </div>
      ),
    },
    { header: 'Código', value: (row) => row.code, render: (row) => row.code },
    { header: 'Descripción', value: (row) => row.description || '', render: (row) => row.description || '—' },
    {
      header: 'Archivo',
      value: (row) => row.originalName || row.pdfPath || '',
      render: (row) => (
        row.fileName
          ? (
            <Button size="sm" variant="outline-primary" onClick={() => handleDownload(row)}>
              <i className="bx bx-download me-1"></i>{row.originalName || 'Descargar'}
            </Button>
            )
          : (row.pdfPath || '—')
      ),
    },
    { header: 'Creada', value: (row) => row.createdAt, render: (row) => formatDate(row.createdAt) },
    {
      header: 'Acciones',
      className: 'text-end',
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end">
          {can('cedulas', 'update') && (
            <Button size="sm" variant="outline-primary" title="Editar" onClick={() => openEdit(row)}>
              <i className="bx bx-edit"></i>
            </Button>
          )}
          {can('cedulas', 'delete') && (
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
      <PageHeader title="Cédulas" subtitle="Metadatos de cédulas de notificación por expediente">
        {auditFilter && (
          <Button variant="outline-secondary" onClick={() => setSearchParams({})}>
            <i className="bx bx-filter-alt me-1"></i>Quitar filtro de expediente
          </Button>
        )}
        {can('cedulas', 'create') && (
          <Button variant="primary" onClick={openCreate}>
            <i className="bx bx-plus me-1"></i>Nueva cédula
          </Button>
        )}
      </PageHeader>

      <DataTable
        columns={columns}
        rows={rows}
        searchPlaceholder="Buscar por expediente, código o descripción"
        emptyMessage="No hay cédulas registradas."
      />

      <FormModal
        show={mode !== null}
        title={mode === 'create' ? 'Nueva cédula' : 'Editar cédula'}
        onHide={closeModal}
        onSubmit={handleSubmit}
        busy={busy}
        submitLabel={mode === 'create' ? 'Crear cédula' : 'Guardar cambios'}
      >
        <Row className="g-3">
          <Col xs={12}>
            <Form.Group controlId="cedulaAudit">
              <Form.Label>Expediente</Form.Label>
              <Form.Select name="auditId" value={form.auditId} onChange={handleChange} required>
                <option value="">Seleccione un expediente</option>
                {auditorias.map((auditoria) => (
                  <option key={auditoria.id} value={auditoria.id}>
                    {auditoria.auditNumber} · {auditoria.ente?.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="cedulaCode">
              <Form.Label>Código</Form.Label>
              <Form.Control name="code" value={form.code} onChange={handleChange} maxLength={50} required />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="cedulaDescription">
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
            <Form.Group controlId="cedulaFile">
              <Form.Label>Archivo</Form.Label>
              <Form.Control
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
                required={mode === 'create'}
              />
              <Form.Text>
                PDF, Word o Excel. Máximo 10 MB.
                {mode === 'edit' ? ' Si selecciona un archivo, se reemplaza el actual.' : ''}
              </Form.Text>
            </Form.Group>
          </Col>
        </Row>
      </FormModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Eliminar cédula"
        message={`¿Confirma que desea eliminar la cédula ${deleteTarget?.code || ''}?`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  )
}
