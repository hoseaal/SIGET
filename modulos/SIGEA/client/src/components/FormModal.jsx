import { Button, Form, Modal } from 'react-bootstrap'

export default function FormModal ({
  show,
  title,
  onHide,
  onSubmit,
  submitLabel = 'Guardar',
  busy = false,
  size,
  children,
}) {
  const handleSubmit = (event) => {
    event.preventDefault()
    if (onSubmit) onSubmit(event)
  }

  return (
    <Modal show={show} onHide={busy ? undefined : onHide} centered size={size}>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!busy}>
          <Modal.Title>{title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>{children}</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? 'Guardando...' : submitLabel}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
