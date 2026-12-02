import { Button, Modal } from 'react-bootstrap'

export default function ConfirmModal ({
  show,
  title = 'Confirmar acción',
  message,
  confirmLabel = 'Eliminar',
  busy = false,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal show={show} onHide={busy ? undefined : onCancel} centered>
      <Modal.Header closeButton={!busy}>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{message}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Procesando...' : confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
