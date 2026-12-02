const dateFormatter = new Intl.DateTimeFormat('es-VE', { dateStyle: 'medium' })
const dateTimeFormatter = new Intl.DateTimeFormat('es-VE', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatDate (value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

export function formatDateTime (value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

export function toDateInput (value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export const STATUS_LABELS = {
  EN_ESPERA: 'En espera',
  RESPONDIDA: 'Respondida',
  VENCIDA: 'Vencida',
  RATIFICADA: 'Ratificada',
  DERIVADA: 'Derivada',
  EN_CURSO: 'En curso',
  CERRADA: 'Cerrada',
  SUSPENDIDA: 'Suspendida',
}

export const STATUS_CLASSES = {
  EN_ESPERA: 'badge-soft-gold',
  RESPONDIDA: 'badge-soft-blue',
  VENCIDA: 'badge-soft-red',
  RATIFICADA: 'badge-soft-green',
  DERIVADA: 'badge-soft-gray',
  EN_CURSO: 'badge-soft-blue',
  CERRADA: 'badge-soft-green',
  SUSPENDIDA: 'badge-soft-red',
}

export const AUDITORIA_ROL_LABELS = {
  COORDINADOR: 'Coordinador',
  AUDITOR: 'Auditor',
  ASISTENTE: 'Asistente',
  SUPERVISOR: 'Supervisor',
}

export function statusLabel (status) {
  return STATUS_LABELS[status] || status || '—'
}

export function statusClass (status) {
  return STATUS_CLASSES[status] || 'badge-soft-gray'
}

export function auditRoleLabel (role) {
  return AUDITORIA_ROL_LABELS[role] || role || '—'
}
