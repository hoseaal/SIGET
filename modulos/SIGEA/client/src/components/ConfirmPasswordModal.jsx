import { useEffect, useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

export default function ConfirmPasswordModal ({
  show,
  title = 'Confirmar eliminación',
  message,
  confirmLabel = 'Eliminar',
  busy = false,
  error = '',
  onCancel,
  onConfirm,
}) {
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (show) setPassword('')
  }, [show])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!password || busy) return
    onConfirm(password)
  }

  return (
    <Modal show={show} onHide={busy ? undefined : onCancel} centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!busy}>
          <Modal.Title>{title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {message && <div className="mb-3">{message}</div>}
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group controlId="deleteConfirmationPassword">
            <Form.Label>Contraseña del usuario</Form.Label>
            <Form.Control
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              maxLength={72}
              autoFocus
              required
            />
            <Form.Text>Confirma tu identidad para eliminar definitivamente.</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="danger" type="submit" disabled={busy || !password}>
            {busy ? 'Eliminando...' : confirmLabel}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
