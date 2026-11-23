import { fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Account from './Account'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock, makeSession } from '../../test-support/mocks'

const ORDER = {
  number: 1,
  tracking: 'SEG-0001',
  date: '1/10/2026 12:00',
  emailUsuario: 'ana@test.com',
  direccion: 'Calle 1, 123',
  telefono: '999',
  items: [{ name: 'Pez Betta', qty: 1, price: 15000 }],
  total: 15000,
  discount: 0,
  itemsCount: 1,
  status: 'En proceso',
}

function renderAccount({ session, orders } = {}) {
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))
  if (orders) localStorage.setItem('bg_orders', JSON.stringify(orders))

  return renderWithProviders(
    <Routes>
      <Route path="/cuenta" element={<Account />} />
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
    </Routes>,
    { initialEntries: ['/cuenta'] }
  )
}

describe('Account', () => {
  const session = { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' }
  let originalFetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
    // El logout llama a POST /auth/logout (mejor esfuerzo) contra auth-service.
    globalThis.fetch = createFetchMock([{ method: 'POST', path: '/auth/logout', status: 204 }])
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    localStorage.clear()
    sessionStorage.clear()
  })

  it('muestra los datos de la cuenta y el mensaje sin compras', () => {
    const { getByText } = renderAccount({ session })

    expect(getByText('Información General de la Cuenta')).toBeTruthy()
    expect(getByText('Ana')).toBeTruthy()
    expect(getByText('ana@test.com')).toBeTruthy()
    expect(getByText('Valparaíso, Chile')).toBeTruthy()
    expect(getByText('No tienes compras registradas todavía.')).toBeTruthy()
  })

  it('muestra solo los pedidos del usuario autenticado', () => {
    const { container, getByText } = renderAccount({
      session,
      orders: [ORDER, { ...ORDER, number: 2, emailUsuario: 'otra@test.com' }],
    })

    expect(container.querySelectorAll('.account-order').length).toBe(1)
    expect(getByText(/Pedido #001/)).toBeTruthy()
    expect(getByText(/Pez Betta x1/)).toBeTruthy()
  })

  it('cierra la sesión y navega al login', () => {
    const { getByText } = renderAccount({ session })

    fireEvent.click(getByText('Cerrar sesión'))

    expect(getByText('LOGIN PAGE')).toBeTruthy()
  })
})
