import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartContext'
import { StockProvider } from './contexts/StockContext'
import { OrdersProvider } from './contexts/OrdersContext'
import { AppRouter } from './router/AppRouter'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <StockProvider>
            <OrdersProvider>
              <AppRouter />
            </OrdersProvider>
          </StockProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
