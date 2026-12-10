// Módulo de acceso al microservicio auth-service (REST + JWT).
// Centraliza las llamadas fetch y el manejo de errores del backend, cuyo
// formato es { status, error, message, details? }.
// La transportación (baseURL, Bearer, ApiError) vive en ./http.
import { authRequest, ApiError } from './http'

export { ApiError }

function usersPath({ page, size } = {}) {
  if (page === undefined && size === undefined) return '/users/list'
  const params = new URLSearchParams()
  if (page !== undefined) params.set('page', String(page))
  if (size !== undefined) params.set('size', String(size))
  return `/users/list?${params.toString()}`
}

export const authApi = {
  // POST /auth/register → 201 con { token, tokenType, expiresIn, user } (auto-login).
  registerUser: ({ nombre, email, password }) =>
    authRequest('/auth/register', { method: 'POST', body: { nombre, email, password } }),

  // POST /auth/login → 200 { token, tokenType, expiresIn, user }.
  // auth-service no emite refresh token: el JWT dura 24h y logout lo revoca.
  loginUser: ({ email, password }) =>
    authRequest('/auth/login', { method: 'POST', body: { email, password } }),

  // POST /auth/logout → 200 (revoca el token activo en auth-service).
  // Requiere el JWT en el header Authorization; el logout es "mejor esfuerzo".
  logoutUser: (token) => authRequest('/auth/logout', { method: 'POST', token }),

  // GET /users/me → 200 usuario del token.
  getMe: (token) => authRequest('/users/me', { token }),

  // GET /users/list (solo admin). auth-service responde la lista completa
  // (sin paginación); page/size se aceptan por compatibilidad futura.
  getUsers: (token, { page, size } = {}) => authRequest(usersPath({ page, size }), { token }),

  // PUT /users/{id}/role (solo admin) → 200 usuario actualizado.
  updateUserRole: (token, id, rol) =>
    authRequest(`/users/${id}/role`, { method: 'PUT', body: { rol }, token }),
}
