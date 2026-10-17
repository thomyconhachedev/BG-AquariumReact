import { createContext, useContext, useEffect, useState } from 'react'

const ORDERS_KEY = 'bg_orders'

function readOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const OrdersContext = createContext(null)

export function OrdersProvider({ children }) {
  const [orders, setOrders] = useState([])

  useEffect(() => {
    setOrders(readOrders())
  }, [])

  const addOrder = (order) => {
    const current = readOrders()
    const next = [order, ...current]
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
    } catch {
      return { success: false, error: 'No se pudo guardar el pedido' }
    }
    setOrders(next)
    return { success: true }
  }

  const getOrdersByEmail = (email) => orders.filter((o) => o.emailUsuario === email)

  const getAllOrders = () => orders

  return (
    <OrdersContext.Provider value={{ orders, addOrder, getOrdersByEmail, getAllOrders }}>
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
