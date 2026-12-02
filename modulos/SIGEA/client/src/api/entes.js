import api from '../utils/helpFetch.js'

export function listEntes () {
  return api.get('/entes')
}

export function createEnte (data) {
  return api.post('/entes', data)
}

export function updateEnte (id, data) {
  return api.put(`/entes/${id}`, data)
}

export function deleteEnte (id) {
  return api.delete(`/entes/${id}`)
}
