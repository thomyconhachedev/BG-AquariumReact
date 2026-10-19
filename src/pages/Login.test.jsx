import { fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Login from './Login'
import { renderWithProviders } from '../../test-support/renderWithProviders'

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

describe('Login', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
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

  it('exige los campos obligatorios al iniciar sesión', () => {
    const { getByRole, getByText } = renderLogin()

    fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))

    expect(getByText('Todos los campos son obligatorios')).toBeTruthy()
  })

  it('muestra error con credenciales incorrectas', () => {
    const { getByPlaceholderText, getByRole, getByText } = renderLogin()

    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'nadie@test.com' } })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: 'clave1234' } })
    fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))

    expect(getByText('Email o contraseña incorrectos')).toBeTruthy()
  })

  it('registra un usuario inválido y muestra el error de contraseña', () => {
    const { getByText, getByPlaceholderText, getByRole } = renderLogin()

    fireEvent.click(getByText('Regístrate aquí'))
    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Nombre completo...'), {
      target: { value: 'Ana Pérez' },
    })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '123' } })
    fireEvent.click(getByText('Registrarme'))

    expect(getByRole('heading', { name: 'Registrarse' })).toBeTruthy()
    expect(getByText('La contraseña debe tener al menos 8 caracteres')).toBeTruthy()
  })

  it('tras registrar correctamente vuelve al formulario de login', () => {
    const { getByText, getByPlaceholderText, getByRole } = renderLogin()

    fireEvent.click(getByText('Regístrate aquí'))
    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Nombre completo...'), {
      target: { value: 'Ana Pérez' },
    })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '12345678' } })
    fireEvent.click(getByText('Registrarme'))

    expect(getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('al iniciar sesión como usuario navega a /cuenta', () => {
    localStorage.setItem(
      'usuarios',
      JSON.stringify([{ nombre: 'Ana', email: 'ana@test.com', password: '12345678', rol: 'usuario' }])
    )
    const { getByPlaceholderText, getByRole, getByText } = renderLogin()

    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '12345678' } })
    fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))

    expect(getByText('CUENTA PAGE')).toBeTruthy()
  })

  it('al iniciar sesión como admin navega a /admin', () => {
    localStorage.setItem(
      'usuarios',
      JSON.stringify([{ nombre: 'Ana', email: 'ana@test.com', password: '12345678', rol: 'admin' }])
    )
    const { getByPlaceholderText, getByRole, getByText } = renderLogin()

    fireEvent.change(getByPlaceholderText('Correo...'), { target: { value: 'ana@test.com' } })
    fireEvent.change(getByPlaceholderText('Contraseña...'), { target: { value: '12345678' } })
    fireEvent.click(getByRole('button', { name: 'Iniciar sesión' }))

    expect(getByText('ADMIN PAGE')).toBeTruthy()
  })
})
