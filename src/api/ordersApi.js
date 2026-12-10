// Capa de acceso a los pedidos del order-service.
// - POST /orders/quote: estima subtotal/descuento/total sin crear la orden.
// - POST /orders: checkout real; reserva stock (409 si no alcanza) y vacía
//   el carrito en el servidor.
// - GET /orders: historial del usuario autenticado.
// - GET /admin/orders + PATCH .../status: panel de administración.
import { orderRequest } from './http'

export const ordersApi = {
  // POST /orders/quote → { subtotal, discount, total, appliedRules }
  quote: (token, items) =>
    orderRequest('/orders/quote', {
      method: 'POST',
      token,
      body: { items: items.map(({ name, variantId, price, qty }) => ({ name, variantId, price, qty })) },
    }),

  // POST /orders/checkout → 201 OrderResponse (number, tracking, totals…).
  // Body opcional con datos de envío; lo faltante lo toma del JWT.
  checkout: (token, shipping = {}) =>
    orderRequest('/orders/checkout', { method: 'POST', token, body: shipping }),

  // GET /orders/mine → pedidos del usuario autenticado.
  getMyOrders: (token) => orderRequest('/orders/mine', { token }),

  // GET /orders/{id} → detalle.
  getOrder: (token, id) => orderRequest(`/orders/${id}`, { token }),

  // GET /orders/{id}/tracking → estado + historial.
  getTracking: (token, id) => orderRequest(`/orders/${id}/tracking`, { token }),

  // GET /admin/orders/list?status= → todos los pedidos (rol admin).
  getAllOrders: (token, { status } = {}) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : ''
    return orderRequest(`/admin/orders/list${query}`, { token })
  },

  // PATCH /admin/orders/{id}/status → cambia estado (máquina de estados).
  updateStatus: (token, id, status) =>
    orderRequest(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      token,
      body: { status },
    }),
}
