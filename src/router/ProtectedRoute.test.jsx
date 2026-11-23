import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { makeSession } from '../../test-support/mocks'

function renderProtected({ role, session, path = '/privada' } = {}) {
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))

  return renderWithProviders(
    <Routes>
      <Route
        path={path}
        element={
          <ProtectedRoute role={role}>
            <div>CONTENIDO PRIVADO</div>
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
    </Routes>,
    { initialEntries: [path] }
  )
}

describe('ProtectedRoute', () => {
  afterEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('redirige a /login cuando no hay sesión', () => {
    const { getByText, queryByText } = renderProtected({ role: 'usuario' })

    expect(getByText('LOGIN PAGE')).toBeTruthy()
    expect(queryByText('CONTENIDO PRIVADO')).toBeNull()
  })

  it('redirige a /login cuando el rol no coincide', () => {
    const { getByText } = renderProtected({
      role: 'admin',
      session: { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' },
    })

    expect(getByText('LOGIN PAGE')).toBeTruthy()
  })

  it('renderiza el contenido cuando el rol coincide', () => {
    const { getByText } = renderProtected({
      role: 'admin',
      session: { nombre: 'Ana', email: 'ana@test.com', rol: 'admin' },
    })

    expect(getByText('CONTENIDO PRIVADO')).toBeTruthy()
  })

  it('renderiza el contenido cuando no se especifica rol', () => {
    const { getByText } = renderProtected({
      session: { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' },
    })

    expect(getByText('CONTENIDO PRIVADO')).toBeTruthy()
  })
})
