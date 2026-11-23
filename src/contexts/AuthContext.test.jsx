import { render, act } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import { createStorageMock, createFetchMock, makeJwt, makeSession } from '../../test-support/mocks'

// Renderiza el AuthProvider y expone la última instancia del contexto
// capturada por un componente sonda (sin mutar variables externas).
function renderProvider() {
  const captured = []
  function Probe() {
    captured.push(useAuth())
    return null
  }
  const utils = render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  )
  return { ...utils, api: () => captured[captured.length - 1] }
}

const USER = { id: 1, nombre: 'Ana', email: 'ana@test.com', rol: 'admin' }
const LOGIN_RESPONSE = {
  token: 'access-token-1',
  tokenType: 'Bearer',
  expiresIn: 3600,
  refreshToken: 'refresh-token-1',
  user: USER,
}

describe('AuthContext con fetch mockeado (auth-service)', () => {
  let originalDescriptor
  let originalFetch
  let fetchMock

  beforeEach(() => {
    originalFetch = globalThis.fetch
    fetchMock = createFetchMock()
    globalThis.fetch = fetchMock

    originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: createStorageMock(),
    })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    if (originalDescriptor) {
      Object.defineProperty(window, 'localStorage', originalDescriptor)
    } else {
      delete window.localStorage
    }
  })

  it('el registro exitoso se envía al backend y nunca guarda contraseñas en localStorage', async () => {
    fetchMock = createFetchMock([
      { method: 'POST', path: '/auth/register', status: 201, body: USER },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().register({ nombre: 'Ana', email: 'ana@test.com', password: '12345678' })
    })

    expect(result.success).toBe(true)
    expect(result.user.rol).toBe('admin')
    const registro = fetchMock.callsTo('/auth/register')
    expect(registro.length).toBe(1)
    expect(registro[0].body).toEqual({ nombre: 'Ana', email: 'ana@test.com', password: '12345678' })
    expect(window.localStorage.getItem('usuarios')).toBeNull()
    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
  })

  it('rechaza el registro cuando la contraseña tiene menos de 8 caracteres', async () => {
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().register({ nombre: 'Ana', email: 'ana@test.com', password: '123' })
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('8 caracteres')
    expect(fetchMock.calls.length).toBe(0)
  })

  it('rechaza un correo con formato inválido', async () => {
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().register({ nombre: 'Ana', email: 'correo-invalido', password: '12345678' })
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('Correo electrónico no válido')
    expect(fetchMock.calls.length).toBe(0)
  })

  it('muestra el error del servidor cuando el correo ya está registrado (409)', async () => {
    fetchMock = createFetchMock([
      {
        method: 'POST',
        path: '/auth/register',
        status: 409,
        body: { status: 409, error: 'Conflict', message: 'Ese correo ya está registrado' },
      },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().register({ nombre: 'Ana', email: 'ana@test.com', password: '12345678' })
    })

    expect(result.success).toBe(false)
    expect(result.error).toBe('Ese correo ya está registrado')
    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
  })

  it('muestra los detalles por campo cuando el backend responde 400', async () => {
    fetchMock = createFetchMock([
      {
        method: 'POST',
        path: '/auth/register',
        status: 400,
        body: {
          status: 400,
          error: 'Bad Request',
          message: 'Datos de entrada inválidos',
          details: [{ field: 'password', message: 'La contraseña debe tener al menos 8 caracteres' }],
        },
      },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().register({ nombre: 'Ana', email: 'ana@test.com', password: '12345678' })
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('8 caracteres')
  })

  it('el login exitoso persiste la sesión (token, refreshToken y usuario) y expone el rol', async () => {
    fetchMock = createFetchMock([
      { method: 'POST', path: '/auth/login', status: 200, body: LOGIN_RESPONSE },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().login('ana@test.com', '12345678')
    })

    expect(result.success).toBe(true)
    expect(result.user.email).toBe('ana@test.com')
    const guardada = JSON.parse(window.localStorage.getItem('sesionActiva'))
    expect(guardada.token).toBe('access-token-1')
    expect(guardada.refreshToken).toBe('refresh-token-1')
    expect(guardada.user.email).toBe('ana@test.com')
    expect(guardada.user.rol).toBe('admin')
    expect(window.localStorage.getItem('sesionActiva')).not.toContain('password')
    expect(api().isAuthenticated()).toBe(true)
    expect(api().hasRole('admin')).toBe(true)
  })

  it('el login falla con credenciales incorrectas', async () => {
    fetchMock = createFetchMock([
      {
        method: 'POST',
        path: '/auth/login',
        status: 401,
        body: { status: 401, error: 'Unauthorized', message: 'Email o contraseña incorrectos' },
      },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().login('nadie@test.com', 'malaclave')
    })

    expect(result.success).toBe(false)
    expect(result.error).toBe('Email o contraseña incorrectos')
    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
    expect(api().isAuthenticated()).toBe(false)
  })

  it('logout llama a /auth/logout con el refresh token y limpia la sesión', async () => {
    fetchMock = createFetchMock([
      { method: 'POST', path: '/auth/login', status: 200, body: LOGIN_RESPONSE },
      { method: 'POST', path: '/auth/logout', status: 204 },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()

    await act(async () => {
      await api().login('ana@test.com', '12345678')
    })
    await act(async () => {
      await api().logout()
    })

    const logoutCall = fetchMock.callsTo('/auth/logout')
    expect(logoutCall.length).toBe(1)
    expect(logoutCall[0].body).toEqual({ refreshToken: 'refresh-token-1' })
    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
    expect(api().user).toBeNull()
  })

  it('logout limpia la sesión local aunque el backend falle', async () => {
    fetchMock = createFetchMock([
      { method: 'POST', path: '/auth/login', status: 200, body: LOGIN_RESPONSE },
      { method: 'POST', path: '/auth/logout', networkError: true },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()

    await act(async () => {
      await api().login('ana@test.com', '12345678')
    })
    await act(async () => {
      await api().logout()
    })

    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
    expect(api().user).toBeNull()
  })

  it('renueva el token al arrancar si el access token expiró', async () => {
    const expirada = makeSession({ exp: Math.floor(Date.now() / 1000) - 60 })
    window.localStorage.setItem('sesionActiva', JSON.stringify(expirada))
    fetchMock = createFetchMock([
      {
        method: 'POST',
        path: '/auth/refresh',
        status: 200,
        body: {
          token: makeJwt(),
          tokenType: 'Bearer',
          expiresIn: 3600,
          refreshToken: 'refresh-renovado',
          user: USER,
        },
      },
    ])
    globalThis.fetch = fetchMock

    const { api } = renderProvider()
    await act(async () => {})

    const refreshCall = fetchMock.callsTo('/auth/refresh')
    expect(refreshCall.length).toBe(1)
    expect(refreshCall[0].body).toEqual({ refreshToken: expirada.refreshToken })
    const guardada = JSON.parse(window.localStorage.getItem('sesionActiva'))
    expect(guardada.refreshToken).toBe('refresh-renovado')
    expect(guardada.user.email).toBe('ana@test.com')
    expect(api().isAuthenticated()).toBe(true)
  })

  it('limpia la sesión si el refresh falla', async () => {
    window.localStorage.setItem(
      'sesionActiva',
      JSON.stringify(makeSession({ exp: Math.floor(Date.now() / 1000) - 60 }))
    )
    fetchMock = createFetchMock([
      {
        method: 'POST',
        path: '/auth/refresh',
        status: 401,
        body: { status: 401, error: 'Unauthorized', message: 'Refresh token inválido' },
      },
    ])
    globalThis.fetch = fetchMock

    const { api } = renderProvider()
    await act(async () => {})

    expect(api().user).toBeNull()
    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
  })

  it('restaura la sesión guardada sin llamar al backend si el token sigue vigente', async () => {
    const vigente = makeSession({ rol: 'admin' })
    window.localStorage.setItem('sesionActiva', JSON.stringify(vigente))

    const { api } = renderProvider()

    expect(api().user.email).toBe('ana@test.com')
    expect(api().hasRole('admin')).toBe(true)
    expect(fetchMock.calls.length).toBe(0)
  })

  it('purga la clave heredada "usuarios" con contraseñas en texto plano', async () => {
    window.localStorage.setItem(
      'usuarios',
      JSON.stringify([{ nombre: 'Ana', email: 'ana@test.com', password: '12345678', rol: 'admin' }])
    )

    renderProvider()

    expect(window.localStorage.getItem('usuarios')).toBeNull()
  })

  it('getUsers pide el listado al backend con el token en el header Authorization', async () => {
    const vigente = makeSession({ rol: 'admin' })
    window.localStorage.setItem('sesionActiva', JSON.stringify(vigente))
    fetchMock = createFetchMock([
      {
        method: 'GET',
        path: '/users',
        status: 200,
        body: [USER, { id: 2, nombre: 'Beto', email: 'beto@test.com', rol: 'usuario' }],
      },
    ])
    globalThis.fetch = fetchMock
    const { api } = renderProvider()
    let result

    await act(async () => {
      result = await api().getUsers()
    })

    expect(result.success).toBe(true)
    expect(result.users.length).toBe(2)
    const llamada = fetchMock.callsTo('/users')[0]
    expect(llamada.method).toBe('GET')
    expect(llamada.headers.Authorization).toBe(`Bearer ${vigente.token}`)
  })
})
