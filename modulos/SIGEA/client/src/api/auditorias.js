import api, { toQuery } from '../utils/helpFetch.js'

export function listAuditorias (params = {}) {
  return api.get(`/auditorias${toQuery(params)}`)
}

export function listMyAuditorias (params = {}) {
  return api.get(`/auditorias/mine${toQuery(params)}`)
}

export function getAuditoria (id) {
  return api.get(`/auditorias/${id}`)
}

export function createAuditoria (data) {
  return api.post('/auditorias', data)
}

export function updateAuditoria (id, data) {
  return api.put(`/auditorias/${id}`, data)
}

export function deleteAuditoria (id, password) {
  return api.delete(`/auditorias/${id}`, { password })
}

export function listTeam (auditId) {
  return api.get(`/auditorias/${auditId}/team`)
}

export function addTeamMember (auditId, data) {
  return api.post(`/auditorias/${auditId}/team`, data)
}

export function removeTeamMember (auditId, teamId) {
  return api.delete(`/auditorias/${auditId}/team/${teamId}`)
}
