import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  currentUser,
  login as loginRequest,
  updateOwnProfile as updateOwnProfileRequest,
} from '../api/auth.js'
import { clearToken, getToken, onUnauthorized, setToken } from '../utils/helpFetch.js'
import { canAccess } from '../utils/permissions.js'

const AuthContext = createContext(null)

export function AuthProvider ({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null)
      setLoading(false)
      return
    }

    try {
      const data = await currentUser()
      setUser(data.user)
    } catch (_) {
      clearToken()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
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
