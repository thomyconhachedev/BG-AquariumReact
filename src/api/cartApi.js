// Capa de acceso al carrito del order-service.
// Requiere JWT: el carrito vive en el servidor, uno por usuario
// (user_id UNIQUE). Los precios y el stock se resuelven en el backend
// contra catalog-service: el price enviado es solo una pista.
import { orderRequest } from './http'

export const cartApi = {
  // GET /cart/current → CartResponse (vacío si el usuario no tiene carrito).
  getCart: (token) => orderRequest('/cart/current', { token }),

  // POST /cart/items → 201 CartResponse. Body: { name, variantId, price, img, qty }.
  addItem: (token, item) =>
    orderRequest('/cart/items', {
      method: 'POST',
      token,
      body: {
        name: item.name,
        variantId: item.variantId ?? undefined,
        price: item.price,
        img: item.img,
        qty: item.qty || 1,
      },
    }),

  // PUT /cart/items/{id} → 200 CartResponse (qty 1..1000).
  updateQty: (token, id, qty) =>
    orderRequest(`/cart/items/${id}`, { method: 'PUT', token, body: { qty } }),

  // DELETE /cart/items/{id} → 200 CartResponse.
  removeItem: (token, id) => orderRequest(`/cart/items/${id}`, { method: 'DELETE', token }),

  // DELETE /cart/clear → 200 CartResponse vacío.
  clear: (token) => orderRequest('/cart/clear', { method: 'DELETE', token }),
}
