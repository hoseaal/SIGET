import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Loading from '../../components/Loading.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { createCedula, deleteCedula, listCedulas, updateCedula } from '../../api/cedulas.js'
import { listAuditorias } from '../../api/auditorias.js'
import { formatDate } from '../../utils/format.js'

const EMPTY_FORM = { auditId: '', code: '', description: '' }

export default function CedulasPage () {
  const { can } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const auditFilter = searchParams.get('auditId') || ''
  const [rows, setRows] = useState([])
  const [auditorias, setAuditorias] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    const [cedulaRows, auditoriaRows] = await Promise.all([
      listCedulas(auditFilter ? { auditId: auditFilter } : {}),
      listAuditorias(),
    ])
    setRows(cedulaRows)
    setAuditorias(auditoriaRows)
  }, [auditFilter])

  useEffect(() => {
    let active = true
    setLoading(true)

    load()
      .catch((error) => toast.error(error.message || 'No se pudieron cargar las cédulas'))
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [load])

  const refresh = async () => {
    try {
      await load()
    } catch (error) {
      toast.error(error.message || 'No se pudieron actualizar las cédulas')
    }
  }

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, auditId: auditFilter || '' })
    setEditing(null)
    setMode('create')
  }

  const openEdit = (row) => {
    setForm({
      auditId: String(row.auditId),
      code: row.code ?? '',
      description: row.description ?? '',
    })
    setEditing(row)
    setMode('edit')
  }

  const closeModal = () => {
    setMode(null)
    setEditing(null)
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

    const payload = {
      auditId: Number(form.auditId),
      code: form.code.trim(),
      description: form.description.trim() || undefined,
    }

    setBusy(true)
    try {
      if (mode === 'create') {
        await createCedula(payload)
        toast.success('Cédula creada correctamente')
      } else {
        await updateCedula(editing.id, payload)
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
    { header: 'PDF', value: (row) => row.pdfPath || '', render: (row) => row.pdfPath || '—' },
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
