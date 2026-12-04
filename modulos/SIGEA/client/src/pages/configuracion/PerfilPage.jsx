import { useEffect, useState } from 'react'
import { Button, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import ChangePasswordModal from '../../components/ChangePasswordModal.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { ROLE_LABELS } from '../../utils/permissions.js'
import { formatDate } from '../../utils/format.js'

const avatar = `${import.meta.env.BASE_URL}assets/img/avatars/1.jpg`

export default function PerfilPage () {
  const { user, can, updateProfile } = useAuth()
  const canEditName = can('profile', 'updateName')
  const [name, setName] = useState(user?.name || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    setName(user?.name || '')
  }, [user?.name])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!canEditName) return

    if (name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.')
      return
    }

    setBusy(true)
    try {
      await updateProfile(name.trim())
      toast.success('Perfil actualizado correctamente')
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el perfil')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Mi perfil"
        subtitle="Administra tus datos personales y credenciales de acceso."
      />

      <Row className="g-4">
        <Col xs={12} xl={7}>
          <div className="card h-100">
            <div className="card-header">
              <h5 className="mb-0">Datos personales</h5>
            </div>
            <div className="card-body">
              <div className="d-flex align-items-center gap-3 mb-4">
                <img
                  src={avatar}
                  alt="Avatar"
                  width="64"
                  height="64"
                  className="rounded-circle"
                />
                <div>
                  <h6 className="mb-1">{user?.name}</h6>
                  <span className="text-muted small">
                    {ROLE_LABELS[user?.rol] || user?.rol}
                  </span>
                </div>
              </div>

              {error && <div className="alert alert-danger">{error}</div>}

              <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                  <Col xs={12} md={6}>
                    <Form.Group controlId="profileName">
                      <Form.Label>Nombre completo</Form.Label>
                      <Form.Control
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        disabled={!canEditName}
                        required={canEditName}
                        minLength={2}
                        maxLength={100}
                      />
                      <Form.Text>
                        {canEditName
                          ? 'Entre 2 y 100 caracteres.'
                          : 'Tu rol no permite modificar el nombre. Contacta al Director o Jefe de División.'}
                      </Form.Text>
                    </Form.Group>
                  </Col>

                  <Col xs={12} md={6}>
                    <Form.Group controlId="profileCi">
                      <Form.Label>Cédula</Form.Label>
                      <Form.Control type="text" value={user?.ci ?? ''} disabled />
                    </Form.Group>
                  </Col>

                  <Col xs={12} md={6}>
                    <Form.Group controlId="profileRole">
                      <Form.Label>Rol</Form.Label>
                      <Form.Control
                        type="text"
                        value={ROLE_LABELS[user?.rol] || user?.rol || ''}
                        disabled
                      />
                    </Form.Group>
                  </Col>

                  <Col xs={12} md={6}>
                    <Form.Group controlId="profileCreatedAt">
                      <Form.Label>Fecha de registro</Form.Label>
                      <Form.Control type="text" value={formatDate(user?.createdAt)} disabled />
                    </Form.Group>
                  </Col>
                </Row>

                {canEditName && (
                  <div className="mt-4">
                    <Button
                      type="submit"
                      disabled={busy || name.trim() === user?.name}
                    >
                      {busy ? 'Guardando...' : 'Guardar cambios'}
                    </Button>
                  </div>
                )}
              </Form>
            </div>
          </div>
        </Col>

        <Col xs={12} xl={5}>
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Seguridad</h5>
            </div>
            <div className="card-body">
              <p className="text-muted">
                Cambia tu contraseña cuando lo necesites. Se solicitará tu contraseña actual
                para confirmar el cambio.
              </p>
              <Button variant="outline-primary" onClick={() => setShowPassword(true)}>
                <i className="bx bx-key me-1"></i>
                Cambiar contraseña
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      <ChangePasswordModal show={showPassword} onHide={() => setShowPassword(false)} />
    </>
  )
}
