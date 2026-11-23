import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRouter } from './AppRouter'
import { AuthProvider } from '../contexts/AuthContext'
import { CartProvider } from '../contexts/CartContext'
import { StockProvider } from '../contexts/StockContext'
import { OrdersProvider } from '../contexts/OrdersContext'
import { makeSession } from '../../test-support/mocks'

function renderApp({ initialEntries = ['/'] } = {}) {
  const originalAlert = window.alert
  const originalScrollTo = window.scrollTo
  window.alert = () => {}
  window.scrollTo = () => {}

  const utils = render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <OrdersProvider>
          <StockProvider>
            <CartProvider>
              <AppRouter />
            </CartProvider>
          </StockProvider>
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
  afterEach(() => {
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
    const { getByRole, restore } = renderApp({ initialEntries: ['/shop'] })

    expect(getByRole('heading', { name: 'Peces de agua dulce' })).toBeTruthy()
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
      JSON.stringify(makeSession({ nombre: 'Admin', email: 'admin@test.com', rol: 'admin' }))
    )
    const { getByText, restore } = renderApp({ initialEntries: ['/admin'] })

    expect(getByText('Historial de compras generales')).toBeTruthy()
    expect(document.title).toBe('BG Aquarium - Mi Cuenta')
    restore()
  })
})
