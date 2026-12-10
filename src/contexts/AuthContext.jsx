import { createContext, useContext, useEffect, useState } from 'react'
import { authApi, ApiError } from '../api/authApi'
import { UNAUTHORIZED_EVENT } from '../api/http'
import { isTokenExpired } from '../utils/jwt'

// La sesión se persiste como { token, user }. NUNCA se guardan contraseñas:
// la validación de credenciales la hace auth-service. auth-service no emite
// refresh token (el JWT dura 24h y logout lo revoca): ante un 401 la sesión
// se cierra y hay que volver a iniciar sesión.
const SESSION_KEY = 'sesionActiva'
// Clave heredada del almacenamiento local de usuarios (con contraseñas en
// texto plano). Se purga al arrancar para que desaparezca del navegador.
const LEGACY_USERS_KEY = 'usuarios'

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || !parsed.token || !parsed.user) return null
    return { token: parsed.token, user: parsed.user }
  } catch {
    return null
  }
}

function persistSession({ token, user }) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }))
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(LEGACY_USERS_KEY)
  } catch {
    /* ignore */
  }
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
  const [token, setToken] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Purge de datos heredados con contraseñas en texto plano.
    try {
      localStorage.removeItem(LEGACY_USERS_KEY)
    } catch {
      /* ignore */
    }

    const session = readSession()
    if (session && !isTokenExpired(session.token)) {
      setUser(session.user)
      setToken(session.token)
    } else {
      // Sin sesión o JWT vencido: no hay refresh token, se limpia.
      clearSession()
    }
    setIsLoading(false)
  }, [])

  // Cualquier 401 de cualquier microservicio (token vencido o revocado)
  // dispara 'bg:unauthorized' desde el cliente HTTP: se cierra la sesión.
  useEffect(() => {
    const onUnauthorized = () => {
      clearSession()
      setUser(null)
      setToken(null)
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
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
      // auth-service responde { token, ..., user }; se acepta también un
      // usuario plano por compatibilidad.
      return { success: true, user: created?.user ?? created }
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
      const session = { token: data.token, user: data.user }
      try {
        persistSession(session)
      } catch {
        return { success: false, error: 'No se pudo iniciar sesión' }
      }
      setUser(data.user)
      setToken(data.token)
      return { success: true, user: data.user }
    } catch (err) {
      return errorResult(err)
    }
  }

  const logout = async () => {
    const session = readSession()
    // La limpieza local es síncrona e inmediata: logout es "mejor esfuerzo"
    // contra el backend (revoca el token activo) y siempre deja la sesión cerrada.
    clearSession()
    setUser(null)
    setToken(null)
    if (session?.token) {
      try {
        await authApi.logoutUser(session.token)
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

  const hasRole = (role) =>
    user !== null && String(user.rol ?? '').toLowerCase() === String(role).toLowerCase()

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, logout, getUsers, isAuthenticated, hasRole }}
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
