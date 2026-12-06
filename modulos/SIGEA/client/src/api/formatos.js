import api, { downloadFile, toQuery } from '../utils/helpFetch.js'

export function listFormatos (params = {}) {
  return api.get(`/formatos${toQuery(params)}`)
}

export function createFormato (formData) {
  return api.postForm('/formatos', formData)
}

export function deleteFormato (id) {
  return api.delete(`/formatos/${id}`)
}

export function downloadFormato (id, fileName = 'formato') {
  return downloadFile(`/formatos/${id}/file`, fileName)
}
