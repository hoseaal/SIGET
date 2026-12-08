import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormModal from '../../components/FormModal.jsx'
import Loading from '../../components/Loading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import useResource from '../../hooks/useResource.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useNotifications } from '../../context/NotificationContext.jsx'
import { answerDetail, createSolicitud, listSolicitudes, ratifyDetail } from '../../api/solicitudes.js'
import { listAuditorias, listMyAuditorias } from '../../api/auditorias.js'
import { GLOBAL_AUDIT_ROLES } from '../../utils/permissions.js'
import { formatDate, formatDateTime } from '../../utils/format.js'

const EMPTY_FORM = { auditId: '', businessDays: 7, detalles: [''] }

export default function SolicitudesPage () {
  const { can, user } = useAuth()
  const isGlobal = GLOBAL_AUDIT_ROLES.includes(user?.rol)
  const { refresh: refreshNotifications } = useNotifications()
  const [searchParams, setSearchParams] = useSearchParams()
  const auditFilter = searchParams.get('auditId') || ''
  const { data, loading, reload } = useResource(
    () => Promise.all([
      listSolicitudes(auditFilter ? { auditId: auditFilter } : {}),
      isGlobal ? listAuditorias() : listMyAuditorias(),
    ]).then(([solicitudRows, auditoriaRows]) => ({
      solicitudes: solicitudRows,
      auditorias: auditoriaRows,
    })),
    [auditFilter, isGlobal],
    { onError: (error) => toast.error(error.message || 'No se pudieron cargar las solicitudes') },
  )
  const rows = data?.solicitudes || []
  const auditorias = data?.auditorias || []
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(null)
  const [answerTarget, setAnswerTarget] = useState(null)
  const [responseText, setResponseText] = useState('')

  const refresh = async (selectedId) => {
    const result = await reload()
    if (selectedId && result) {
      setSelected(result.solicitudes.find((item) => item.id === selectedId) || null)
    }
  }

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, auditId: auditFilter || '' })
    setShowCreate(true)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleDetailChange = (index, value) => {
    setForm((current) => ({
      ...current,
      detalles: current.detalles.map((detail, position) => (position === index ? value : detail)),
    }))
  }

  const addDetail = () => {
    setForm((current) => ({ ...current, detalles: [...current.detalles, ''] }))
  }

  const removeDetail = (index) => {
    setForm((current) => ({
      ...current,
      detalles: current.detalles.filter((_, position) => position !== index),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const detalles = form.detalles.map((detail) => detail.trim()).filter(Boolean)

    if (!form.auditId) {
      toast.warning('Seleccione un expediente')
      return
    }

    if (detalles.length === 0) {
      toast.warning('Agregue al menos un detalle')
      return
    }

    setBusy(true)
    try {
      await createSolicitud({
        auditId: Number(form.auditId),
        businessDays: Number(form.businessDays),
        detalles,
      })
      toast.success('Solicitud creada correctamente')
      setShowCreate(false)
      await refresh()
      refreshNotifications()
    } catch (error) {
      toast.error(error.message || 'No se pudo crear la solicitud')
    } finally {
      setBusy(false)
    }
  }

  const handleAnswer = async (event) => {
    event.preventDefault()

    if (!responseText.trim()) {
      toast.warning('Ingrese la respuesta')
      return
    }

    const solicitudId = selected?.id
    setBusy(true)
    try {
      await answerDetail(answerTarget.id, responseText.trim())
      toast.success('Respuesta registrada correctamente')
      setAnswerTarget(null)
      setResponseText('')
      await refresh(solicitudId)
      refreshNotifications()
    } catch (error) {
      toast.error(error.message || 'No se pudo registrar la respuesta')
    } finally {
      setBusy(false)
    }
  }

  const handleRatify = async (detail) => {
    const solicitudId = selected?.id
    setBusy(true)
    try {
      const data = await ratifyDetail(detail.id)
      if (data?.detalle?.status === 'DERIVADA') {
        toast.info(data.message || 'El detalle fue derivado')
      } else {
        toast.success(data?.message || 'Ratificación registrada')
      }
      await refresh(solicitudId)
      refreshNotifications()
    } catch (error) {
      toast.error(error.message || 'No se pudo ratificar el detalle')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { header: 'Número', value: (row) => row.id, render: (row) => row.id },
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
    { header: 'Creada', value: (row) => row.createdAt, render: (row) => formatDateTime(row.createdAt) },
    { header: 'Vence', value: (row) => row.dueDate, render: (row) => formatDate(row.dueDate) },
    { header: 'Detalles', value: (row) => row.detalles?.length ?? 0, render: (row) => row.detalles?.length ?? 0 },
    { header: 'Estado', value: (row) => row.status, render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Acciones',
      className: 'text-end',
      render: (row) => (
        <Button size="sm" variant="outline-primary" onClick={() => setSelected(row)}>
          <i className="bx bx-show me-1"></i>Detalles
        </Button>
      ),
    },
  ]

  if (loading) return <Loading />

  return (
    <>
      <PageHeader
        title="Solicitudes y ratificación"
        subtitle="Solicitudes de información, respuestas y ratificaciones"
      >
        {auditFilter && (
          <Button variant="outline-secondary" onClick={() => setSearchParams({})}>
            <i className="bx bx-filter-alt me-1"></i>Quitar filtro de expediente
          </Button>
        )}
        {can('solicitudes', 'create') && (
          <Button variant="primary" onClick={openCreate}>
            <i className="bx bx-plus me-1"></i>Nueva solicitud
          </Button>
        )}
      </PageHeader>

      <DataTable
        columns={columns}
        rows={rows}
        searchPlaceholder="Buscar por expediente o ente"
        emptyMessage="No hay solicitudes registradas."
        groupBy={(row) => row.auditoria?.id ?? 'sin-expediente'}
        renderGroupHeader={(key, groupRows) => {
          const auditoria = groupRows[0]?.auditoria

          return (
            <span className="d-inline-flex align-items-center gap-2">
              <i className="bx bx-folder-open"></i>
              <span className="fw-semibold">{auditoria?.auditNumber || 'Sin expediente'}</span>
              <span className="text-muted">{auditoria?.ente?.name || ''}</span>
              <span className="badge bg-label-primary">{groupRows.length}</span>
            </span>
          )
        }}
      />

      <Modal show={Boolean(selected)} onHide={() => setSelected(null)} centered size="xl">
        <Modal.Header closeButton>
          <Modal.Title>Solicitud #{selected?.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selected && (
            <>
              <div className="d-flex flex-wrap gap-4 mb-3 small text-muted">
                <span>Expediente: <strong>{selected.auditoria?.auditNumber}</strong></span>
                <span>Ente: <strong>{selected.auditoria?.ente?.name}</strong></span>
                <span>Creada: <strong>{formatDateTime(selected.createdAt)}</strong></span>
                <span>Vence: <strong>{formatDate(selected.dueDate)}</strong></span>
                <span>Estado: <StatusBadge status={selected.status} /></span>
              </div>

              <div className="table-responsive">
                <table className="table table-cet align-middle">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Detalle</th>
                      <th>Vence</th>
                      <th>Estado</th>
                      <th>Respuestas</th>
                      <th>Ratificaciones</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.detalles?.map((detail, index) => (
                      <tr key={detail.id}>
                        <td>{index + 1}</td>
                        <td style={{ minWidth: 240 }}>
                          {detail.detailRequest}
                          {detail.respuestas?.length > 0 && (
                            <div className="small text-muted mt-1">
                              {detail.respuestas.map((answer) => (
                                <div key={answer.id}>
                                  <i className="bx bx-message-rounded-dots me-1"></i>
                                  {answer.responseText}
                                  <span className="ms-1">({formatDateTime(answer.createdAt)})</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {detail.ratificaciones?.length > 0 && (
                            <div className="small text-muted mt-1">
                              {detail.ratificaciones.map((ratificacion) => (
                                <div key={ratificacion.id}>
                                  <i className="bx bx-check-shield me-1"></i>
                                  Ratificación {ratificacion.ratificationNumber}
                                  <span className="ms-1">({formatDateTime(ratificacion.createdAt)})</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td>{formatDate(detail.dueDate)}</td>
                        <td><StatusBadge status={detail.status} /></td>
                        <td>{detail.respuestas?.length ?? 0}</td>
                        <td>{detail.ratificaciones?.length ?? 0}</td>
                        <td className="text-end">
                          <div className="d-flex gap-1 justify-content-end">
                            {can('solicitudes', 'answer') && (
                              <Button
                                size="sm"
                                variant="outline-primary"
                                title="Responder"
                                onClick={() => { setAnswerTarget(detail); setResponseText('') }}
                              >
                                <i className="bx bx-reply"></i>
                              </Button>
                            )}
                            {can('solicitudes', 'ratify') && (
                              <Button
                                size="sm"
                                variant="outline-success"
                                title={(detail.ratificaciones?.length ?? 0) >= 2 ? 'Derivar' : 'Ratificar'}
                                disabled={busy}
                                onClick={() => handleRatify(detail)}
                              >
                                <i className="bx bx-check-shield"></i>
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setSelected(null)}>Cerrar</Button>
        </Modal.Footer>
      </Modal>

      <FormModal
        show={showCreate}
        title="Nueva solicitud"
        onHide={() => setShowCreate(false)}
        onSubmit={handleSubmit}
        busy={busy}
        submitLabel="Crear solicitud"
        size="lg"
      >
        <Row className="g-3">
          <Col xs={12} md={8}>
            <Form.Group controlId="solicitudAudit">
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
          <Col xs={12} md={4}>
            <Form.Group controlId="solicitudDays">
              <Form.Label>Días hábiles</Form.Label>
              <Form.Control
                type="number"
                name="businessDays"
                min={1}
                max={60}
                value={form.businessDays}
                onChange={handleChange}
                required
              />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Label>Detalles</Form.Label>
            {form.detalles.map((detail, index) => (
              <div className="d-flex gap-2 mb-2" key={`detail-${index}`}>
                <Form.Control
                  value={detail}
                  maxLength={500}
                  placeholder={`Detalle ${index + 1}`}
                  onChange={(event) => handleDetailChange(index, event.target.value)}
                />
                <Button
                  variant="outline-danger"
                  title="Quitar"
                  disabled={form.detalles.length === 1}
                  onClick={() => removeDetail(index)}
                >
                  <i className="bx bx-trash"></i>
                </Button>
              </div>
            ))}
            <Button variant="outline-primary" size="sm" onClick={addDetail}>
              <i className="bx bx-plus me-1"></i>Agregar detalle
            </Button>
          </Col>
        </Row>
      </FormModal>

      <FormModal
        show={Boolean(answerTarget)}
        title="Responder detalle"
        onHide={() => setAnswerTarget(null)}
        onSubmit={handleAnswer}
        busy={busy}
        submitLabel="Registrar respuesta"
      >
        <p className="text-muted small">{answerTarget?.detailRequest}</p>
        <Form.Group controlId="responseText">
          <Form.Label>Respuesta</Form.Label>
          <Form.Control
            as="textarea"
            rows={4}
            maxLength={5000}
            value={responseText}
            onChange={(event) => setResponseText(event.target.value)}
            required
          />
        </Form.Group>
      </FormModal>
    </>
  )
}
