import api, { toQuery } from '../utils/helpFetch.js'

export function listCedulas (params = {}) {
  return api.get(`/cedulas${toQuery(params)}`)
}

export function createCedula (data) {
  return api.post('/cedulas', data)
}

export function updateCedula (id, data) {
  return api.put(`/cedulas/${id}`, data)
}

export function deleteCedula (id) {
  return api.delete(`/cedulas/${id}`)
}
