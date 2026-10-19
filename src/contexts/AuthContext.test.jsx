import { render, act } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import { createStorageMock } from '../../test-support/mocks'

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

describe('AuthContext con localStorage mockeado', () => {
  let originalDescriptor

  beforeEach(() => {
    originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: createStorageMock(),
    })
  })

  afterEach(() => {
    if (originalDescriptor) {
      Object.defineProperty(window, 'localStorage', originalDescriptor)
    } else {
      delete window.localStorage
    }
  })

  it('el primer usuario registrado obtiene rol admin y queda persistido', () => {
    const { api } = renderProvider()
    let result

    act(() => {
      result = api().register({ nombre: 'Ana', email: 'ana@test.com', password: '12345678' })
    })

    expect(result.success).toBe(true)
    const guardados = JSON.parse(window.localStorage.getItem('usuarios'))
    expect(guardados.length).toBe(1)
    expect(guardados[0].rol).toBe('admin')
  })

  it('rechaza el registro cuando la contraseña tiene menos de 8 caracteres', () => {
    const { api } = renderProvider()
    let result

    act(() => {
      result = api().register({ nombre: 'Ana', email: 'ana@test.com', password: '123' })
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('8 caracteres')
    expect(window.localStorage.getItem('usuarios')).toBeNull()
  })

  it('rechaza un correo con formato inválido', () => {
    const { api } = renderProvider()
    let result

    act(() => {
      result = api().register({ nombre: 'Ana', email: 'correo-invalido', password: '12345678' })
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('Correo electrónico no válido')
  })

  it('el login exitoso persiste la sesión activa y expone el rol', () => {
    window.localStorage.setItem(
      'usuarios',
      JSON.stringify([
        { nombre: 'Ana', email: 'ana@test.com', password: '12345678', rol: 'admin' },
      ])
    )
    const { api } = renderProvider()
    let result

    act(() => {
      result = api().login('ana@test.com', '12345678')
    })

    expect(result.success).toBe(true)
    expect(JSON.parse(window.localStorage.getItem('sesionActiva')).email).toBe('ana@test.com')
    expect(api().isAuthenticated()).toBe(true)
    expect(api().hasRole('admin')).toBe(true)
  })

  it('el login falla con credenciales incorrectas', () => {
    const { api } = renderProvider()
    let result

    act(() => {
      result = api().login('nadie@test.com', 'malaclave')
    })

    expect(result.success).toBe(false)
    expect(window.localStorage.getItem('sesionActiva')).toBeNull()
  })
})
