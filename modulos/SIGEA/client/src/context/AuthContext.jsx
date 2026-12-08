import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  currentUser,
  login as loginRequest,
  updateOwnProfile as updateOwnProfileRequest,
} from '../api/auth.js'
import { TOKEN_KEY, clearToken, getToken, onUnauthorized, setToken } from '../utils/helpFetch.js'
import { canAccess } from '../utils/permissions.js'

const AuthContext = createContext(null)

export function AuthProvider ({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const token = getToken()

    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }

    try {
      const data = await currentUser()
      if (getToken() !== token) return
      setUser(data.user)
    } catch (error) {
      if (getToken() === token && error?.status === 401) {
        clearToken()
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === TOKEN_KEY) refresh()
    }
    const handleFocus = () => refresh()
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [refresh])

  useEffect(() => onUnauthorized(() => setUser(null)), [])

  const login = async (ci, password) => {
    const data = await loginRequest(ci, password)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    clearToken()
    setUser(null)
  }

  const updateProfile = async (name) => {
    const data = await updateOwnProfileRequest(name)
    setUser(data.user)
    return data.user
  }

  const hasRole = (...roles) => Boolean(user && roles.includes(user.rol))
  const can = (module, action) => canAccess(user?.rol, module, action)

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh, updateProfile, hasRole, can }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth () {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return context
}
