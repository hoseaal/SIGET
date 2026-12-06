import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { listSolicitudes } from '../api/solicitudes.js'
import {
  listNotifications,
  markAllNotificationsRead,
  markAuditNotificationsRead,
  markNotificationRead,
} from '../api/notifications.js'
import { useAuth } from './AuthContext.jsx'

const NotificationContext = createContext(null)
const REFRESH_INTERVAL = 60000

function startOfToday () {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function buildAlerts (solicitudes) {
  const details = solicitudes.flatMap((solicitud) => (
    (solicitud.detalles || []).map((detalle) => ({
      ...detalle,
      solicitudId: solicitud.id,
      auditId: solicitud.auditId,
      auditNumber: solicitud.auditoria?.auditNumber || '',
      enteName: solicitud.auditoria?.ente?.name || '',
    }))
  ))

  const today = startOfToday()
  const pending = details.filter((detalle) => detalle.status === 'EN_ESPERA')
  const overdue = pending.filter((detalle) => {
    if (!detalle.dueDate) return false
    const dueDate = new Date(detalle.dueDate)
    return !Number.isNaN(dueDate.getTime()) && dueDate < today
  })

  const items = [...overdue, ...pending.filter((detalle) => !overdue.includes(detalle))]
    .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0))
    .slice(0, 6)

  return {
    pending,
    overdue,
    items,
    counts: {
      pending: pending.length,
      overdue: overdue.length,
      total: pending.length,
    },
  }
}

export function NotificationProvider ({ children }) {
  const { user } = useAuth()
  const [solicitudes, setSolicitudes] = useState([])
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const refresh = useCallback(async () => {
    if (!user) {
      if (mounted.current) {
        setSolicitudes([])
        setNotifications([])
        setUnread(0)
      }
      return []
    }

    if (mounted.current) setLoading(true)

    try {
      const [rows, persisted] = await Promise.all([
        listSolicitudes(),
        listNotifications(),
      ])

      if (mounted.current) {
        setSolicitudes(rows)
        setNotifications(persisted.items || [])
        setUnread(persisted.unread || 0)
        setError(null)
      }
      return rows
    } catch (err) {
      if (mounted.current) setError(err.message || 'No se pudieron cargar las notificaciones')
      return []
    } finally {
      if (mounted.current) setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setSolicitudes([])
      setNotifications([])
      setUnread(0)
      return undefined
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    refresh()
    const timer = setInterval(refreshWhenVisible, REFRESH_INTERVAL)
    document.addEventListener('visibilitychange', refreshWhenVisible)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [user, refresh])

  const markRead = useCallback(async (id) => {
    let wasUnread = false

    setNotifications((current) => current.map((notification) => {
      if (notification.id !== id || notification.leidaAt) return notification
      wasUnread = true
      return { ...notification, leidaAt: new Date().toISOString() }
    }))

    if (wasUnread) setUnread((current) => Math.max(0, current - 1))

    try {
      await markNotificationRead(id)
    } catch (err) {
      if (mounted.current) setError(err.message || 'No se pudo marcar la notificación')
    }
  }, [])

  const markAllRead = useCallback(async () => {
    setNotifications((current) => current.map((notification) => (
      notification.leidaAt ? notification : { ...notification, leidaAt: new Date().toISOString() }
    )))
    setUnread(0)

    try {
      await markAllNotificationsRead()
    } catch (err) {
      if (mounted.current) setError(err.message || 'No se pudieron marcar las notificaciones')
    }
  }, [])

  const markAuditRead = useCallback(async (auditId) => {
    setNotifications((current) => current.map((notification) => (
      String(notification.idAudit) !== String(auditId) || notification.leidaAt
        ? notification
        : { ...notification, leidaAt: new Date().toISOString() }
    )))

    try {
      await markAuditNotificationsRead(auditId)
      await refresh()
    } catch (err) {
      if (mounted.current) setError(err.message || 'No se pudieron marcar las notificaciones del expediente')
    }
  }, [refresh])

  const alerts = useMemo(() => buildAlerts(solicitudes), [solicitudes])

  return (
    <NotificationContext.Provider value={{
      solicitudes,
      alerts,
      notifications,
      unread,
      loading,
      error,
      refresh,
      markRead,
      markAllRead,
      markAuditRead,
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications () {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('useNotifications debe usarse dentro de NotificationProvider')
  return context
}
