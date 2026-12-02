import { useCallback, useEffect, useState } from 'react'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Loading from '../../components/Loading.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { changePassword, createUser, deleteUser, listUsers, updateUser } from '../../api/users.js'
import { ROLE_LABELS, ROLE_OPTIONS } from '../../utils/permissions.js'
import { formatDate } from '../../utils/format.js'

const EMPTY_FORM = {
  name: '',
  ci: '',
  password: '',
  rol: 'ASISTENTE_ADMINISTRATIVO',
}

export default function UsuariosPage () {
  const { user, can } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [passwordTarget, setPasswordTarget] = useState(null)
  const [password, setPassword] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    try {
      setRows(await listUsers())
    } catch (error) {
      toast.error(error.message || 'No se pudieron cargar los usuarios')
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
    setForm({ name: row.name, ci: String(row.ci), password: '', rol: row.rol })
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

    if (!form.name.trim() || !form.ci.trim()) {
      toast.warning('El nombre y la cédula son obligatorios')
      return
    }

    if (mode === 'create' && form.password.length < 10) {
      toast.warning('La contraseña debe tener al menos 10 caracteres')
      return
    }

    setBusy(true)
    try {
      if (mode === 'create') {
        await createUser({
          name: form.name.trim(),
          ci: Number(form.ci),
          password: form.password,
          rol: form.rol,
        })
        toast.success('Usuario creado correctamente')
      } else {
        await updateUser(editing.id, { name: form.name.trim(), rol: form.rol })
        toast.success('Usuario actualizado correctamente')
      }

      closeModal()
      await load()
    } catch (error) {
      toast.error(error.message || 'No se pudo guardar el usuario')
    } finally {
      setBusy(false)
    }
  }

  const handlePassword = async (event) => {
    event.preventDefault()

    if (password.length < 10) {
      toast.warning('La contraseña debe tener al menos 10 caracteres')
      return
    }

    setBusy(true)
    try {
      await changePassword(passwordTarget.id, password)
      toast.success('Contraseña actualizada correctamente')
      setPasswordTarget(null)
      setPassword('')
    } catch (error) {
      toast.error(error.message || 'No se pudo cambiar la contraseña')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await deleteUser(deleteTarget.id)
      toast.success('Usuario eliminado correctamente')
      setDeleteTarget(null)
      await load()
    } catch (error) {
      toast.error(error.message || 'No se pudo eliminar el usuario')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { header: 'Nombre', value: (row) => row.name, render: (row) => row.name },
    { header: 'Cédula', value: (row) => row.ci, render: (row) => row.ci },
    { header: 'Rol', value: (row) => ROLE_LABELS[row.rol] || row.rol, render: (row) => ROLE_LABELS[row.rol] || row.rol },
    {
      header: 'Auditorías',
      value: (row) => row._count?.auditoriasAsignadas ?? 0,
      render: (row) => row._count?.auditoriasAsignadas ?? 0,
    },
    { header: 'Creado', value: (row) => row.createdAt, render: (row) => formatDate(row.createdAt) },
    {
      header: 'Acciones',
      className: 'text-end',
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end">
          {can('users', 'update') && (
            <Button size="sm" variant="outline-primary" title="Editar" onClick={() => openEdit(row)}>
              <i className="bx bx-edit"></i>
            </Button>
          )}
          {can('users', 'update') && (
            <Button
              size="sm"
              variant="outline-secondary"
              title="Cambiar contraseña"
              onClick={() => { setPasswordTarget(row); setPassword('') }}
            >
              <i className="bx bx-key"></i>
            </Button>
          )}
          {can('users', 'delete') && row.id !== user?.id && (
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
      <PageHeader title="Usuarios" subtitle="Cuentas, roles y acceso al sistema">
        {can('users', 'create') && (
          <Button variant="primary" onClick={openCreate}>
            <i className="bx bx-plus me-1"></i>Nuevo usuario
          </Button>
        )}
      </PageHeader>

      <DataTable columns={columns} rows={rows} searchPlaceholder="Buscar por nombre, cédula o rol" emptyMessage="No hay usuarios registrados." />

      <FormModal
        show={mode !== null}
        title={mode === 'create' ? 'Nuevo usuario' : 'Editar usuario'}
        onHide={closeModal}
        onSubmit={handleSubmit}
        busy={busy}
        submitLabel={mode === 'create' ? 'Crear usuario' : 'Guardar cambios'}
      >
        <Row className="g-3">
          <Col xs={12}>
            <Form.Group controlId="userName">
              <Form.Label>Nombre completo</Form.Label>
              <Form.Control name="name" value={form.name} onChange={handleChange} maxLength={100} required />
            </Form.Group>
          </Col>
          <Col xs={12} md={6}>
            <Form.Group controlId="userCi">
              <Form.Label>Cédula</Form.Label>
              <Form.Control
                name="ci"
                value={form.ci}
                onChange={handleChange}
                inputMode="numeric"
                disabled={mode === 'edit'}
                required
              />
            </Form.Group>
          </Col>
          <Col xs={12} md={6}>
            <Form.Group controlId="userRol">
              <Form.Label>Rol</Form.Label>
              <Form.Select name="rol" value={form.rol} onChange={handleChange}>
                {ROLE_OPTIONS.map((role) => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          {mode === 'create' && (
            <Col xs={12}>
              <Form.Group controlId="userPassword">
                <Form.Label>Contraseña</Form.Label>
                <Form.Control
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={72}
                  required
                />
                <Form.Text>Entre 10 y 72 caracteres.</Form.Text>
              </Form.Group>
            </Col>
          )}
        </Row>
      </FormModal>

      <FormModal
        show={Boolean(passwordTarget)}
        title={`Cambiar contraseña: ${passwordTarget?.name || ''}`}
        onHide={() => { setPasswordTarget(null); setPassword('') }}
        onSubmit={handlePassword}
        busy={busy}
        submitLabel="Actualizar contraseña"
      >
        <Form.Group controlId="newPassword">
          <Form.Label>Nueva contraseña</Form.Label>
          <Form.Control
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={10}
            maxLength={72}
            required
          />
          <Form.Text>Entre 10 y 72 caracteres.</Form.Text>
        </Form.Group>
      </FormModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Eliminar usuario"
        message={`¿Confirma que desea eliminar a ${deleteTarget?.name || ''}? Esta acción no se puede deshacer.`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  )
}
