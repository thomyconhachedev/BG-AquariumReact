import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartContext'
import { OrdersProvider } from './contexts/OrdersContext'
import { AppRouter } from './router/AppRouter'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <OrdersProvider>
            <AppRouter />
          </OrdersProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
