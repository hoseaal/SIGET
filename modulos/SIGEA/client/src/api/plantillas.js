import api, { downloadFile, toQuery } from '../utils/helpFetch.js'

export function listPlantillas (params = {}) {
  return api.get(`/plantillas${toQuery(params)}`)
}

export function createPlantilla (formData) {
  return api.postForm('/plantillas', formData)
}

export function deletePlantilla (id) {
  return api.delete(`/plantillas/${id}`)
}

export function downloadPlantilla (id, fileName = 'plantilla') {
  return downloadFile(`/plantillas/${id}/file`, fileName)
}
