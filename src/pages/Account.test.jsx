import { fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Account from './Account'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock, makeSession } from '../../test-support/mocks'

// Shape de OrderResponse del order-service (number/tracking string,
// status enum en minúsculas, date 'dd-MM-yyyy HH:mm').
const ORDER = {
  id: 1,
  number: 'ORD-2026-00001',
  tracking: 'BGA-9F3K2X',
  date: '01-10-2026 12:00',
  emailUsuario: 'ana@test.com',
  nombreCliente: 'Ana Pérez',
  direccion: 'Calle 1, 123',
  telefono: '999',
  items: [{ name: 'Pez Betta', qty: 1, price: 15000 }],
  total: 15000,
  discount: 0,
  itemsCount: 1,
  status: 'pendiente',
}

function renderAccount({ session, orders = [] } = {}) {
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))

  globalThis.fetch = createFetchMock([
    { method: 'GET', path: '/orders/mine', status: 200, body: orders },
    { method: 'POST', path: '/auth/logout', status: 204 },
  ])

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
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    localStorage.clear()
    sessionStorage.clear()
  })

  it('muestra los datos de la cuenta y el mensaje sin compras', async () => {
    const { getByText, findByText } = renderAccount({ session })

    expect(getByText('Información General de la Cuenta')).toBeTruthy()
    expect(getByText('Ana')).toBeTruthy()
    expect(getByText('ana@test.com')).toBeTruthy()
    expect(getByText('Valparaíso, Chile')).toBeTruthy()
    await findByText('No tienes compras registradas todavía.')
    // El historial se pide al order-service con el JWT del usuario.
    expect(globalThis.fetch.wasCalled('/orders/mine')).toBe(true)
  })

  it('muestra los pedidos devueltos por el backend con su estado real', async () => {
    const { container, findByText } = renderAccount({ session, orders: [ORDER] })

    await findByText(/ORD-2026-00001/)
    expect(container.querySelectorAll('.account-order').length).toBe(1)
    expect(container.textContent).toContain('BGA-9F3K2X')
    expect(container.textContent).toContain('Pendiente')
    expect(getByTextSafe(container, 'Pez Betta x1')).toBeTruthy()
  })

  it('cierra la sesión y navega al login', () => {
    const { getByText } = renderAccount({ session })

    fireEvent.click(getByText('Cerrar sesión'))

    expect(getByText('LOGIN PAGE')).toBeTruthy()
  })
})

function getByTextSafe(container, text) {
  return Array.from(container.querySelectorAll('p')).find((p) => p.textContent.includes(text))
}
