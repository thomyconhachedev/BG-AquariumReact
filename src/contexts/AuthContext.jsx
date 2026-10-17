import { createContext, useContext, useEffect, useState } from 'react'

const USERS_KEY = 'usuarios'
const SESSION_KEY = 'sesionActiva'

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [usuarios, setUsuarios] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setUsuarios(readUsers())
    setUser(readSession())
    setIsLoading(false)
  }, [])

  const register = ({ nombre, email, password }) => {
    if (!nombre || !email || !password) {
      return { success: false, error: 'Todos los campos son obligatorios' }
    }
    if (password.length < 8) {
      return { success: false, error: 'La contraseña debe tener al menos 8 caracteres' }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Correo electrónico no válido' }
    }
    const current = readUsers()
    const exists = current.some((u) => u.email === email)
    if (exists) {
      return { success: false, error: 'Ese correo ya está registrado' }
    }
    const rol = current.length === 0 ? 'admin' : 'usuario'
    const newUser = { nombre, email, password, rol }
    const next = [...current, newUser]
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(next))
    } catch {
      return { success: false, error: 'No se pudo guardar el usuario' }
    }
    setUsuarios(next)
    return { success: true }
  }

  const login = (email, password) => {
    if (!email || !password) {
      return { success: false, error: 'Todos los campos son obligatorios' }
    }
    const current = readUsers()
    const found = current.find((u) => u.email === email && u.password === password)
    if (!found) {
      return { success: false, error: 'Email o contraseña incorrectos' }
    }
    const session = { nombre: found.nombre, email: found.email, rol: found.rol || 'usuario' }
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      return { success: false, error: 'No se pudo iniciar sesión' }
    }
    setUser(session)
    return { success: true, user: session }
  }

  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      /* ignore */
    }
    setUser(null)
  }

  const isAuthenticated = () => user !== null

  const hasRole = (role) => user !== null && user.rol === role

  return (
    <AuthContext.Provider
      value={{ user, usuarios, isLoading, login, register, logout, isAuthenticated, hasRole }}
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
