import { useEffect, useState } from 'react'
import { Alert, Form } from 'react-bootstrap'
import { toast } from 'react-toastify'
import FormModal from './FormModal.jsx'
import { changeOwnPassword } from '../api/auth.js'

const EMPTY_FORM = { currentPassword: '', password: '', confirmPassword: '' }

export default function ChangePasswordModal ({ show, onHide }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (show) {
      setForm(EMPTY_FORM)
      setError('')
      setBusy(false)
    }
  }, [show])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.currentPassword || !form.password || !form.confirmPassword) {
      setError('Complete todos los campos.')
      return
    }

    if (form.password.length < 10) {
      setError('La nueva contraseña debe tener al menos 10 caracteres.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas nuevas no coinciden.')
      return
    }

    setBusy(true)
    try {
      await changeOwnPassword(form.currentPassword, form.password)
      toast.success('Contraseña actualizada correctamente')
      onHide()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la contraseña')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormModal
      show={show}
      title="Cambiar contraseña"
      onHide={onHide}
      onSubmit={handleSubmit}
      busy={busy}
      submitLabel="Actualizar contraseña"
    >
      {error && <Alert variant="danger">{error}</Alert>}

      <Form.Group controlId="currentPassword" className="mb-3">
        <Form.Label>Contraseña actual</Form.Label>
        <Form.Control
          type="password"
          name="currentPassword"
          value={form.currentPassword}
          onChange={handleChange}
          autoComplete="current-password"
          required
        />
      </Form.Group>

      <Form.Group controlId="newPassword" className="mb-3">
        <Form.Label>Nueva contraseña</Form.Label>
        <Form.Control
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={10}
          maxLength={72}
          required
        />
        <Form.Text>Entre 10 y 72 caracteres.</Form.Text>
      </Form.Group>

      <Form.Group controlId="confirmPassword">
        <Form.Label>Confirmar nueva contraseña</Form.Label>
        <Form.Control
          type="password"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={10}
          maxLength={72}
          required
        />
      </Form.Group>
    </FormModal>
  )
}
