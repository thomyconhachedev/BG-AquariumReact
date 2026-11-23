import { fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Admin from './Admin'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock, makeSession } from '../../test-support/mocks'

const ORDER = {
  number: 7,
  tracking: 'SEG-0007',
  date: '2/10/2026 15:30',
  emailUsuario: 'cliente@test.com',
  direccion: 'Av. Libertad 456',
  telefono: '988',
  items: [{ name: 'Pez Betta (Negro) - Macho', qty: 2, price: 15000 }],
  total: 30000,
  discount: 0,
  itemsCount: 2,
  status: 'En proceso',
}

function renderAdmin({ session, orders } = {}) {
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))
  if (orders) localStorage.setItem('bg_orders', JSON.stringify(orders))

  return renderWithProviders(
    <Routes>
      <Route path="/admin" element={<Admin />} />
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
    </Routes>,
    { initialEntries: ['/admin'] }
  )
}

describe('Admin', () => {
  const session = { nombre: 'Admin', email: 'admin@test.com', rol: 'admin' }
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

  it('muestra el historial general y el mensaje sin pedidos', () => {
    const { getByText } = renderAdmin({ session })

    expect(getByText('Historial de compras generales')).toBeTruthy()
    expect(getByText('No hay pedidos registrados todavía.')).toBeTruthy()
  })

  it('lista todos los pedidos mostrando el usuario que los hizo', () => {
    const { container, getByText } = renderAdmin({
      session,
      orders: [ORDER, { ...ORDER, number: 8, emailUsuario: 'otra@test.com' }],
    })

    expect(container.querySelectorAll('.account-order').length).toBe(2)
    expect(getByText(/Usuario: cliente@test.com/)).toBeTruthy()
    expect(getByText(/Pedido #007/)).toBeTruthy()
  })

  it('cierra la sesión y navega al login', () => {
    const { getByText } = renderAdmin({ session })

    fireEvent.click(getByText('Cerrar sesión'))

    expect(getByText('LOGIN PAGE')).toBeTruthy()
  })
})
