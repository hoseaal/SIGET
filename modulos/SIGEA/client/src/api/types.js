import api from '../utils/helpFetch.js'

export function listAuditoriaTypes () {
  return api.get('/auditoria-types')
}

export function createAuditoriaType (data) {
  return api.post('/auditoria-types', data)
}
