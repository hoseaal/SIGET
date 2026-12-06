import api, { downloadFile, toQuery } from '../utils/helpFetch.js'

export function listCedulas (params = {}) {
  return api.get(`/cedulas${toQuery(params)}`)
}

export function createCedula (formData) {
  return api.postForm('/cedulas', formData)
}

export function updateCedula (id, formData) {
  return api.putForm(`/cedulas/${id}`, formData)
}

export function deleteCedula (id) {
  return api.delete(`/cedulas/${id}`)
}

export function downloadCedula (id, fileName = 'cedula') {
  return downloadFile(`/cedulas/${id}/file`, fileName)
}
