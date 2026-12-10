import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { ordersApi } from '../api/ordersApi'

// Pedidos en el order-service. El historial (GET /orders) y el panel de
// admin (GET /admin/orders) se cargan desde el servidor: ya no existe la
// clave local 'bg_orders' ni el filtrado por email en el cliente (el
// backend devuelve solo los pedidos del usuario del JWT).
const OrdersContext = createContext(null)

function toResult(err) {
  const details = Array.isArray(err?.details) ? err.details : []
  const detailMessages = details.map((d) => d?.message).filter(Boolean)
  return {
    success: false,
    status: err?.status,
    details: err?.details,
    error: detailMessages.join('. ') || err?.message || 'Error del servidor',
  }
}

export function OrdersProvider({ children }) {
  const { user, token } = useAuth()
  const [orders, setOrders] = useState([])
  const [allOrders, setAllOrders] = useState([])

  // Historial del usuario autenticado.
  useEffect(() => {
    let cancelled = false
    if (user && token) {
      ordersApi
        .getMyOrders(token)
        .then((data) => {
          if (!cancelled) setOrders(Array.isArray(data) ? data : [])
        })
        .catch(() => {
          if (!cancelled) setOrders([])
        })
    } else {
      setOrders([])
    }
    return () => {
      cancelled = true
    }
  }, [user, token])

  // POST /orders → checkout real: reserva stock (409 si no alcanza),
  // crea el pedido y vacía el carrito en el servidor.
  const addOrder = async (shipping) => {
    if (!token) return { success: false, error: 'Debes iniciar sesión para comprar' }
    try {
      const order = await ordersApi.checkout(token, shipping)
      setOrders((prev) => [order, ...prev])
      return { success: true, order }
    } catch (err) {
      return toResult(err)
    }
  }

  // Historial propio (los pedidos ya vienen filtrados por el backend).
  const getOrdersByEmail = () => orders

  // Todos los pedidos (solo admin): se cargan bajo demanda.
  const getAllOrders = async () => {
    if (!token) return { success: false, error: 'No hay sesión activa' }
    try {
      const data = await ordersApi.getAllOrders(token)
      const list = Array.isArray(data) ? data : []
      setAllOrders(list)
      return { success: true, orders: list }
    } catch (err) {
      return toResult(err)
    }
  }

  return (
    <OrdersContext.Provider
      value={{ orders, allOrders, addOrder, getOrdersByEmail, getAllOrders }}
    >
      {children}
    </OrdersContext.Provider>
  )
}

export function useOrders() {
  const ctx = useContext(OrdersContext)
  if (!ctx) {
    throw new Error('useOrders debe usarse dentro de <OrdersProvider>')
  }
  return ctx
}
