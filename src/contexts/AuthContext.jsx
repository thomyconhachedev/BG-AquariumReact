import { createContext, useContext, useEffect, useState } from 'react'
import { authApi, ApiError } from '../api/authApi'
import { isTokenExpired } from '../utils/jwt'

// La sesión se persiste como { token, refreshToken, user }. NUNCA se guardan
// contraseñas: la validación de credenciales la hace auth-service.
const SESSION_KEY = 'sesionActiva'
// Clave heredada del almacenamiento local de usuarios (con contraseñas en
// texto plano). Se purga al arrancar para que desaparezca del navegador.
const LEGACY_USERS_KEY = 'usuarios'

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || !parsed.token || !parsed.user) return null
    return { token: parsed.token, refreshToken: parsed.refreshToken || null, user: parsed.user }
  } catch {
    return null
  }
}

function persistSession({ token, refreshToken, user }) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, refreshToken, user }))
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(LEGACY_USERS_KEY)
  } catch {
    /* ignore */
  }
}

// Un refresh token solo vale una vez. Para que el doble montaje de StrictMode
// (o dos consumidores a la vez) no lo consuma dos veces, la renovación se
// comparte a nivel de módulo y el resultado ya persistido se devuelve a todos
// los que esperen la misma petición.
let inFlightRefresh = null

function refreshSessionShared(refreshToken) {
  if (inFlightRefresh && inFlightRefresh.refreshToken === refreshToken) {
    return inFlightRefresh.promise
  }
  const entry = { refreshToken, promise: null }
  entry.promise = authApi.refreshSession(refreshToken).then((data) => {
    persistSession({ token: data.token, refreshToken: data.refreshToken, user: data.user })
    return data
  })
  const done = () => {
    if (inFlightRefresh === entry) inFlightRefresh = null
  }
  entry.promise.then(done, done)
  inFlightRefresh = entry
  return entry.promise
}

// Traduce el formato de errores del backend ({ status, error, message,
// details? }) al { success, error } que consume la UI.
function errorResult(err) {
  if (err instanceof ApiError || err?.isApiError) {
    const details = Array.isArray(err.details) ? err.details : []
    const detailMessages = details.map((d) => d?.message).filter(Boolean)
    return { success: false, error: detailMessages.join('. ') || err.message }
  }
  return { success: false, error: 'No se pudo conectar con el servidor' }
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Purge de datos heredados con contraseñas en texto plano.
    try {
      localStorage.removeItem(LEGACY_USERS_KEY)
    } catch {
      /* ignore */
    }

    const session = readSession()
    if (!session) {
      clearSession()
      setIsLoading(false)
      return undefined
    }

    // Token vigente: la sesión se restaura sin llamar al backend.
    if (!isTokenExpired(session.token)) {
      setUser(session.user)
      setIsLoading(false)
      return undefined
    }

    // Token vencido: se intenta renovar con el refresh token.
    if (!session.refreshToken) {
      clearSession()
      setIsLoading(false)
      return undefined
    }

    let cancelled = false
    refreshSessionShared(session.refreshToken).then(
      (data) => {
        if (cancelled) return
        setUser(data.user)
        setIsLoading(false)
      },
      () => {
        // Refresh inválido, expirado o ya usado: se limpia la sesión.
        if (cancelled) return
        clearSession()
        setUser(null)
        setIsLoading(false)
      }
    )
    return () => {
      cancelled = true
    }
  }, [])

  const register = async ({ nombre, email, password }) => {
    if (!nombre || !email || !password) {
      return { success: false, error: 'Todos los campos son obligatorios' }
    }
    if (password.length < 8) {
      return { success: false, error: 'La contraseña debe tener al menos 8 caracteres' }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Correo electrónico no válido' }
    }
    try {
      const created = await authApi.registerUser({ nombre, email, password })
      return { success: true, user: created }
    } catch (err) {
      return errorResult(err)
    }
  }

  const login = async (email, password) => {
    if (!email || !password) {
      return { success: false, error: 'Todos los campos son obligatorios' }
    }
    try {
      const data = await authApi.loginUser({ email, password })
      const session = { token: data.token, refreshToken: data.refreshToken, user: data.user }
      try {
        persistSession(session)
      } catch {
        return { success: false, error: 'No se pudo iniciar sesión' }
      }
      setUser(data.user)
      return { success: true, user: data.user }
    } catch (err) {
      return errorResult(err)
    }
  }

  const logout = async () => {
    const session = readSession()
    // La limpieza local es síncrona e inmediata: logout es "mejor esfuerzo"
    // contra el backend (204 idempotente) y siempre deja la sesión cerrada.
    clearSession()
    setUser(null)
    if (session?.refreshToken) {
      try {
        await authApi.logoutUser(session.refreshToken)
      } catch {
        /* mejor esfuerzo */
      }
    }
  }

  // Listado de usuarios (solo rol admin): lo expone el contexto para que las
  // páginas admin lo consuman bajo demanda. No se cachea en estado porque
  // ningún componente lo usa de forma continua.
  const getUsers = async ({ page, size } = {}) => {
    const session = readSession()
    const token = session?.token
    if (!token) {
      return { success: false, error: 'No hay sesión activa' }
    }
    try {
      const data = await authApi.getUsers(token, { page, size })
      const users = Array.isArray(data) ? data : (data?.content ?? [])
      return { success: true, users }
    } catch (err) {
      return errorResult(err)
    }
  }

  const isAuthenticated = () => user !== null

  const hasRole = (role) => user !== null && user.rol === role

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, getUsers, isAuthenticated, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return ctx
}
