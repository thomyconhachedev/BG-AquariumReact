// Módulo de acceso al microservicio auth-service (REST + JWT).
// Centraliza las llamadas fetch y el manejo de errores del backend, cuyo
// formato es { status, error, message, details? }.
const DEFAULT_BASE_URL = 'http://localhost:8081/api/v1'

// Vite inyecta import.meta.env en dev/build. En otros entornos (tests con
// esbuild/Karma) puede no existir, por eso se protege el acceso.
function resolveBaseUrl() {
  const configured =
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
    DEFAULT_BASE_URL
  return String(configured).replace(/\/+$/, '')
}

const BASE_URL = resolveBaseUrl()

// Error normalizado del backend: conserva status, error, message y details.
export class ApiError extends Error {
  constructor(status, error, message, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.error = error
    this.details = details
    this.isApiError = true
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Network Error', 'No se pudo conectar con el servidor')
  }

  if (response.status === 204) {
    return null
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.error,
      data?.message || 'Error inesperado del servidor',
      data?.details
    )
  }
  return data
}

function usersPath({ page, size } = {}) {
  if (page === undefined && size === undefined) return '/users'
  const params = new URLSearchParams()
  if (page !== undefined) params.set('page', String(page))
  if (size !== undefined) params.set('size', String(size))
  return `/users?${params.toString()}`
}

export const authApi = {
  // POST /auth/register → 201 usuario creado (sin token).
  registerUser: ({ nombre, email, password }) =>
    request('/auth/register', { method: 'POST', body: { nombre, email, password } }),

  // POST /auth/login → 200 { token, tokenType, expiresIn, refreshToken, user }.
  loginUser: ({ email, password }) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  // POST /auth/refresh → 200 con la misma forma que login (tokens nuevos).
  refreshSession: (refreshToken) =>
    request('/auth/refresh', { method: 'POST', body: { refreshToken } }),

  // POST /auth/logout → 204 (idempotente, mejor esfuerzo).
  logoutUser: (refreshToken) =>
    request('/auth/logout', { method: 'POST', body: { refreshToken } }),

  // GET /users/me → 200 usuario del token.
  getMe: (token) => request('/users/me', { token }),

  // GET /users (solo admin), opcionalmente paginado con ?page=&size=.
  getUsers: (token, { page, size } = {}) => request(usersPath({ page, size }), { token }),

  // PUT /users/{id}/role (solo admin) → 200 usuario actualizado.
  updateUserRole: (token, id, rol) =>
    request(`/users/${id}/role`, { method: 'PUT', body: { rol }, token }),
}
