// Cliente HTTP compartido por los 3 microservicios.
//
// - Cada servicio tiene su propia baseURL (ver src/config.js).
// - Los errores del backend siguen el formato { status, error, message,
//   details? } y se normalizan en ApiError.
// - Un 401 dispara el evento global 'bg:unauthorized' para que AuthContext
//   cierre la sesión (el auth-service no expone refresh token: ante un token
//   vencido/revocado solo queda volver a iniciar sesión).
import { AUTH_URL, CATALOG_URL, ORDER_URL } from '../config'

export const UNAUTHORIZED_EVENT = 'bg:unauthorized'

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

function notifyUnauthorized() {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return
  try {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
  } catch {
    /* entornos sin CustomEvent (tests) */
  }
}

export async function request(baseUrl, path, { method = 'GET', body, token, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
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
    if (response.status === 401) {
      notifyUnauthorized()
    }
    throw new ApiError(
      response.status,
      data?.error,
      data?.message || 'Error inesperado del servidor',
      data?.details
    )
  }
  return data
}

export const authRequest = (path, options) => request(AUTH_URL, path, options)
export const catalogRequest = (path, options) => request(CATALOG_URL, path, options)
export const orderRequest = (path, options) => request(ORDER_URL, path, options)
