import { fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Admin from './Admin'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock, makeSession } from '../../test-support/mocks'

const ORDER = {
  id: 7,
  number: 'ORD-2026-00007',
  tracking: 'BGA-7T2M9Q',
  date: '02-10-2026 15:30',
  emailUsuario: 'cliente@test.com',
  nombreCliente: 'Cliente Uno',
  direccion: 'Av. Libertad 456',
  telefono: '988',
  items: [{ name: 'Pez Betta (Negro) - Macho', qty: 2, price: 15000 }],
  total: 30000,
  discount: 0,
  itemsCount: 2,
  status: 'pagado',
}

function renderAdmin({ session, orders = [] } = {}) {
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))

  globalThis.fetch = createFetchMock([
    { method: 'GET', path: '/admin/orders/list', status: 200, body: orders },
    { method: 'POST', path: '/auth/logout', status: 204 },
  ])

  return renderWithProviders(
    <Routes>
      <Route path="/admin" element={<Admin />} />
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
    </Routes>,
    { initialEntries: ['/admin'] }
  )
}

describe('Admin', () => {
  const session = { nombre: 'Admin', email: 'admin@test.com', rol: 'ADMIN' }
  let originalFetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    localStorage.clear()
    sessionStorage.clear()
  })

  it('muestra el historial general y el mensaje sin pedidos', async () => {
    const { getByText, findByText } = renderAdmin({ session })

    expect(getByText('Historial de compras generales')).toBeTruthy()
    await findByText('No hay pedidos registrados todavía.')
    expect(globalThis.fetch.wasCalled('/admin/orders/list')).toBe(true)
  })

  it('lista todos los pedidos mostrando el usuario que los hizo', async () => {
    const { container, findByText } = renderAdmin({
      session,
      orders: [ORDER, { ...ORDER, id: 8, number: 'ORD-2026-00008', emailUsuario: 'otra@test.com' }],
    })

    await findByText(/ORD-2026-00007/)
    expect(container.querySelectorAll('.account-order').length).toBe(2)
    expect(container.textContent).toContain('Usuario: cliente@test.com')
    expect(container.textContent).toContain('Pagado')
  })

  it('cierra la sesión y navega al login', () => {
    const { getByText } = renderAdmin({ session })

    fireEvent.click(getByText('Cerrar sesión'))

    expect(getByText('LOGIN PAGE')).toBeTruthy()
  })
})
