import { useCallback, useEffect, useState } from 'react'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Loading from '../../components/Loading.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { createEnte, deleteEnte, listEntes, updateEnte } from '../../api/entes.js'

const EMPTY_FORM = {
  name: '',
  rif: '',
  acronym: '',
  authority: '',
  phone: '',
  address: '',
}

export default function EntesPage () {
  const { can } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    try {
      setRows(await listEntes())
    } catch (error) {
      toast.error(error.message || 'No se pudieron cargar los entes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setEditing(null)
    setMode('create')
  }

  const openEdit = (row) => {
    setForm({
      name: row.name ?? '',
      rif: row.rif ?? '',
      acronym: row.acronym ?? '',
      authority: row.authority ?? '',
      phone: row.phone ?? '',
      address: row.address ?? '',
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

  const cleanPayload = () => ({
    name: form.name.trim(),
    rif: form.rif.trim(),
    acronym: form.acronym.trim() || undefined,
    authority: form.authority.trim() || undefined,
    phone: form.phone.trim() || undefined,
    address: form.address.trim() || undefined,
  })

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.name.trim() || !form.rif.trim()) {
      toast.warning('El nombre y el RIF son obligatorios')
      return
    }

    setBusy(true)
    try {
      if (mode === 'create') {
        await createEnte(cleanPayload())
        toast.success('Ente creado correctamente')
      } else {
        await updateEnte(editing.id, cleanPayload())
        toast.success('Ente actualizado correctamente')
      }

      closeModal()
      await load()
    } catch (error) {
      toast.error(error.message || 'No se pudo guardar el ente')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await deleteEnte(deleteTarget.id)
      toast.success('Ente eliminado correctamente')
      setDeleteTarget(null)
      await load()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar el ente')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { header: 'Nombre', value: (row) => row.name, render: (row) => row.name },
    { header: 'RIF', value: (row) => row.rif, render: (row) => row.rif },
    { header: 'Siglas', value: (row) => row.acronym || '', render: (row) => row.acronym || '—' },
    { header: 'Autoridad', value: (row) => row.authority || '', render: (row) => row.authority || '—' },
    { header: 'Teléfono', value: (row) => row.phone || '', render: (row) => row.phone || '—' },
    {
      header: 'Expedientes',
      value: (row) => row.auditorias?.length ?? 0,
      render: (row) => row.auditorias?.length ?? 0,
    },
    {
      header: 'Acciones',
      className: 'text-end',
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end">
          {can('entes', 'update') && (
            <Button size="sm" variant="outline-primary" title="Editar" onClick={() => openEdit(row)}>
              <i className="bx bx-edit"></i>
            </Button>
          )}
          {can('entes', 'delete') && (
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
      <PageHeader title="Entes" subtitle="Organismos sujetos a auditoría">
        {can('entes', 'create') && (
          <Button variant="primary" onClick={openCreate}>
            <i className="bx bx-plus me-1"></i>Nuevo ente
          </Button>
        )}
      </PageHeader>

      <DataTable columns={columns} rows={rows} searchPlaceholder="Buscar por nombre, RIF o siglas" emptyMessage="No hay entes registrados." />

      <FormModal
        show={mode !== null}
        title={mode === 'create' ? 'Nuevo ente' : 'Editar ente'}
        onHide={closeModal}
        onSubmit={handleSubmit}
        busy={busy}
        submitLabel={mode === 'create' ? 'Crear ente' : 'Guardar cambios'}
      >
        <Row className="g-3">
          <Col xs={12} md={7}>
            <Form.Group controlId="enteName">
              <Form.Label>Nombre</Form.Label>
              <Form.Control name="name" value={form.name} onChange={handleChange} maxLength={100} required />
            </Form.Group>
          </Col>
          <Col xs={12} md={5}>
            <Form.Group controlId="enteRif">
              <Form.Label>RIF</Form.Label>
              <Form.Control name="rif" value={form.rif} onChange={handleChange} maxLength={50} required />
            </Form.Group>
          </Col>
          <Col xs={12} md={4}>
            <Form.Group controlId="enteAcronym">
              <Form.Label>Siglas</Form.Label>
              <Form.Control name="acronym" value={form.acronym} onChange={handleChange} maxLength={10} />
            </Form.Group>
          </Col>
          <Col xs={12} md={4}>
            <Form.Group controlId="enteAuthority">
              <Form.Label>Autoridad</Form.Label>
              <Form.Control name="authority" value={form.authority} onChange={handleChange} maxLength={100} />
            </Form.Group>
          </Col>
          <Col xs={12} md={4}>
            <Form.Group controlId="entePhone">
              <Form.Label>Teléfono</Form.Label>
              <Form.Control name="phone" value={form.phone} onChange={handleChange} maxLength={11} />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="enteAddress">
              <Form.Label>Dirección</Form.Label>
              <Form.Control as="textarea" rows={2} name="address" value={form.address} onChange={handleChange} maxLength={500} />
            </Form.Group>
          </Col>
        </Row>
      </FormModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Eliminar ente"
        message={`¿Confirma que desea eliminar ${deleteTarget?.name || ''}? Si tiene expedientes asociados no se podrá eliminar.`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  )
}
