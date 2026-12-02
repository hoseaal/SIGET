import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { listSolicitudes } from '../api/solicitudes.js'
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const refresh = useCallback(async () => {
    if (!user) {
      if (mounted.current) setSolicitudes([])
      return []
    }

    if (mounted.current) setLoading(true)

    try {
      const rows = await listSolicitudes()
      if (mounted.current) {
        setSolicitudes(rows)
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

  const alerts = useMemo(() => buildAlerts(solicitudes), [solicitudes])

  return (
    <NotificationContext.Provider value={{ solicitudes, alerts, loading, error, refresh }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications () {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('useNotifications debe usarse dentro de NotificationProvider')
  return context
}
