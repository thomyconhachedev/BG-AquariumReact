// Helper de render agnóstico del framework: envuelve el componente bajo prueba
// con todos los contextos de la app y un MemoryRouter, para pruebas de páginas
// y componentes que dependen de rutas y estado global.
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../src/contexts/AuthContext'
import { OrdersProvider } from '../src/contexts/OrdersContext'
import { StockProvider } from '../src/contexts/StockContext'
import { CartProvider } from '../src/contexts/CartContext'

export function AppProviders({ children, initialEntries = ['/'] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <OrdersProvider>
          <StockProvider>
            <CartProvider>{children}</CartProvider>
          </StockProvider>
        </OrdersProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

export function renderWithProviders(ui, { initialEntries = ['/'] } = {}) {
  return render(ui, {
    wrapper: ({ children }) => (
      <AppProviders initialEntries={initialEntries}>{children}</AppProviders>
    ),
  })
}
