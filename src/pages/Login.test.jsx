import { act, fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Login from './Login'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock } from '../../test-support/mocks'

function renderLogin(initialEntries = ['/login']) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cuenta" element={<div>CUENTA PAGE</div>} />
      <Route path="/admin" element={<div>ADMIN PAGE</div>} />
    </Routes>,
    { initialEntries }
  )
}

function loginResponse(rol) {
  return {
    token: 'access-token-1',
    tokenType: 'Bearer',
    expiresIn: 3600,
    refreshToken: 'refresh-token-1',
    user: { id: 1, nombre: 'Ana Pérez', email: 'ana@test.com', rol },
  }
}

describe('Login', () => {
  let originalFetch

  beforeEach(() => {
    localStorage.clear()
    originalFetch = globalThis.fetch
    globalThis.fetch = createFetchMock()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    localStorage.clear()
  })

  it('renderiza el formulario de inicio de sesión', () => {
    const { getByRole, getByPlaceholderText } = renderLogin()

    expect(getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(getByPlaceholderText('Correo...')).toBeTruthy()
    expect(getByPlaceholderText('Contraseña...')).toBeTruthy()
  })

  it('cambia al formulario de registro', () => {
    const { getByText, getByRole } = renderLogin()

    fireEvent.click(getByText('Regístrate aquí'))

    expect(getByRole('heading', { name: 'Registrarse' })).toBeTruthy()
    expect(getByText('Registrarme')).toBeTruthy()
  })

  it('exige los campos obligatorios al iniciar sesión', async () => {
    const { getByRole, getByText } = renderLogin()

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))
    })

    expect(getByText('Todos los campos son obligatorios')).toBeTruthy()
  })

  it('muestra error con credenciales incorrectas', async () => {
    globalThis.fetch = createFetchMock([
      {
        method: 'POST',
        path: '/auth/login',
        status: 401,
        body: { status: 401, error: 'Unauthorized', message: 'Email o contraseña incorrectos' },
      },
    ])
    const { getByPlaceholderText, getByRole, getByText } = renderLogin()

    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'nadie@test.com' } })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: 'clave1234' } })
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))
    })

    expect(getByText('Email o contraseña incorrectos')).toBeTruthy()
  })

  it('registra un usuario inválido y muestra el error de contraseña', async () => {
    const { getByText, getByPlaceholderText, getByRole } = renderLogin()

    fireEvent.click(getByText('Regístrate aquí'))
    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Nombre completo...'), {
      target: { value: 'Ana Pérez' },
    })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '123' } })
    await act(async () => {
      fireEvent.click(getByText('Registrarme'))
    })

    expect(getByRole('heading', { name: 'Registrarse' })).toBeTruthy()
    expect(getByText('La contraseña debe tener al menos 8 caracteres')).toBeTruthy()
  })

  it('tras registrar correctamente vuelve al formulario de login', async () => {
    globalThis.fetch = createFetchMock([
      {
        method: 'POST',
        path: '/auth/register',
        status: 201,
        body: { id: 1, nombre: 'Ana Pérez', email: 'ana@test.com', rol: 'usuario' },
      },
    ])
    const { getByText, getByPlaceholderText, getByRole } = renderLogin()

    fireEvent.click(getByText('Regístrate aquí'))
    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Nombre completo...'), {
      target: { value: 'Ana Pérez' },
    })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '12345678' } })
    await act(async () => {
      fireEvent.click(getByText('Registrarme'))
    })

    expect(getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('al iniciar sesión como usuario navega a /cuenta', async () => {
    globalThis.fetch = createFetchMock([
      { method: 'POST', path: '/auth/login', status: 200, body: loginResponse('usuario') },
    ])
    const { getByPlaceholderText, getByRole, getByText } = renderLogin()

    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '12345678' } })
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))
    })

    expect(getByText('CUENTA PAGE')).toBeTruthy()
  })

  it('al iniciar sesión como admin navega a /admin', async () => {
    globalThis.fetch = createFetchMock([
      { method: 'POST', path: '/auth/login', status: 200, body: loginResponse('admin') },
    ])
    const { getByPlaceholderText, getByRole, getByText } = renderLogin()

    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '12345678' } })
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))
    })

    expect(getByText('ADMIN PAGE')).toBeTruthy()
  })
})
