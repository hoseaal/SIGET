import api from '../utils/helpFetch.js'

export function listNotifications () {
  return api.get('/notifications')
}

export function markNotificationRead (id) {
  return api.patch(`/notifications/${id}/read`)
}

export function markAuditNotificationsRead (auditId) {
  return api.patch(`/notifications/audit/${auditId}/read`)
}

export function markAllNotificationsRead () {
  return api.patch('/notifications/read-all')
}
