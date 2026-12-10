import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRouter } from './AppRouter'
import { AuthProvider } from '../contexts/AuthContext'
import { CartProvider } from '../contexts/CartContext'
import { OrdersProvider } from '../contexts/OrdersContext'
import { makeSession, createFetchMock } from '../../test-support/mocks'

function renderApp({ initialEntries = ['/'] } = {}) {
  const originalAlert = window.alert
  const originalScrollTo = window.scrollTo
  window.alert = () => {}
  window.scrollTo = () => {}

  const utils = render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <OrdersProvider>
          <CartProvider>
            <AppRouter />
          </CartProvider>
        </OrdersProvider>
      </AuthProvider>
    </MemoryRouter>
  )

  return {
    ...utils,
    restore() {
      window.alert = originalAlert
      window.scrollTo = originalScrollTo
    },
  }
}

describe('AppRouter', () => {
  let originalFetch

  beforeEach(() => {
    // Los providers consumen los 3 microservicios: se mockea todo.
    globalThis.fetch = createFetchMock([
      { method: 'GET', path: '/categories/list', status: 200, body: [] },
      { method: 'GET', path: '/products/list', status: 200, body: [] },
      { method: 'GET', path: '/orders/mine', status: 200, body: [] },
      { method: 'GET', path: '/admin/orders/list', status: 200, body: [] },
      { method: 'POST', path: '/auth/logout', status: 204 },
    ])
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    localStorage.clear()
    sessionStorage.clear()
    document.title = 'BG Aquarium'
  })

  it('renderiza Home en la ruta raíz y actualiza el título', () => {
    const { getByText, restore } = renderApp()

    expect(getByText('Nuestra variedad')).toBeTruthy()
    expect(document.title).toBe('BG Aquarium')
    restore()
  })

  it('renderiza el carrito y cambia el título del documento', () => {
    const { getByText, restore } = renderApp({ initialEntries: ['/carrito'] })

    expect(getByText('Mi carrito')).toBeTruthy()
    expect(document.title).toBe('BG Aquarium - Mi Carrito')
    restore()
  })

  it('renderiza la tienda en /shop', () => {
    const { container, restore } = renderApp({ initialEntries: ['/shop'] })

    // /shop ahora carga categorías y productos desde catalog-service.
    expect(container.querySelector('.shop-layout')).toBeTruthy()
    restore()
  })

  it('protege /cuenta y redirige al login sin sesión', () => {
    const { getByRole, restore } = renderApp({ initialEntries: ['/cuenta'] })

    expect(getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    restore()
  })

  it('permite /admin con sesión de administrador', () => {
    localStorage.setItem(
      'sesionActiva',
      JSON.stringify(makeSession({ nombre: 'Admin', email: 'admin@test.com', rol: 'ADMIN' }))
    )
    const { getByText, restore } = renderApp({ initialEntries: ['/admin'] })

    expect(getByText('Historial de compras generales')).toBeTruthy()
    expect(document.title).toBe('BG Aquarium - Mi Cuenta')
    restore()
  })
})
