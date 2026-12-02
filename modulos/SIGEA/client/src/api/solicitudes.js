import api, { toQuery } from '../utils/helpFetch.js'

export function listSolicitudes (params = {}) {
  return api.get(`/solicitudes${toQuery(params)}`)
}

export function createSolicitud (data) {
  return api.post('/solicitudes', data)
}

export function answerDetail (id, responseText) {
  return api.put(`/solicitudes/detalles/${id}/responder`, { responseText })
}

export function ratifyDetail (id) {
  return api.post(`/solicitudes/detalles/${id}/ratificar`, {})
}
