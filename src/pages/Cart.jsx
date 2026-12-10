import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useOrders } from '../contexts/OrdersContext'
import { useAuth } from '../contexts/AuthContext'
import { formatPrice } from '../utils/pricing'
import './Cart.css'

// Traduce los conflicts[] del 409 de stock (variantId, requested,
// available) a mensajes legibles usando los nombres del carrito.
function stockConflictsToMessages(conflicts, cart) {
  if (!Array.isArray(conflicts)) return []
  return conflicts.map((conflict) => {
    const item = cart.find((i) => i.variantId === conflict.variantId)
    const label = item ? item.name.replace(/ - (Macho|Hembra)$/, '') : conflict.variantId
    return `${label}: disponible ${conflict.available}, pediste ${conflict.requested}`
  })
}

export default function Cart() {
  const { cart, changeQty, removeItem, clearCart, totals, syncing } = useCart()
  const { addOrder } = useOrders()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    nombre: user?.nombre || '',
    email: user?.email || '',
    direccion: '',
    telefono: '',
  })
  const [successSummary, setSuccessSummary] = useState(null)
  const [stockErrors, setStockErrors] = useState([])
  const [loginRequired, setLoginRequired] = useState(false)
  const [shippingError, setShippingError] = useState(false)
  const [checkoutError, setCheckoutError] = useState(null)
  const [placing, setPlacing] = useState(false)

  const totalItems = totals.itemsCount

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleCheckout = async () => {
    if (placing || syncing) return
    if (!form.nombre.trim() || !form.email.trim() || !form.direccion.trim()) {
      setShippingError(true)
      return
    }
    if (!user) {
      setLoginRequired(true)
      return
    }

    setPlacing(true)
    try {
      // POST /orders: el order-service valida/reserva stock (409 si no
      // alcanza), calcula pricing, crea el pedido y vacía el carrito.
      const result = await addOrder({
        nombre: form.nombre.trim(),
        email: form.email.trim(),
        direccion: form.direccion.trim(),
        telefono: form.telefono.trim(),
      })

      if (result.success) {
        const order = result.order
        setSuccessSummary({
          number: order.number,
          tracking: order.tracking,
          nombre: form.nombre.trim(),
          direccion: form.direccion.trim(),
          telefono: form.telefono.trim(),
          total: order.total,
        })
        // El servidor ya vació el carrito: se refleja en la UI.
        await clearCart()
      } else if (result.status === 409 && result.details?.conflicts) {
        setStockErrors(stockConflictsToMessages(result.details.conflicts, cart))
      } else {
        setCheckoutError(result.error || 'No se pudo procesar el pedido')
      }
    } finally {
      setPlacing(false)
    }
  }

  const handleSuccessClose = () => {
    setSuccessSummary(null)
    navigate('/shop')
  }

  return (
    <>
      <main className="cart-full">
        <section className="cart-full__products">
          <h2>Mi carrito</h2>
          {cart.length === 0 ? (
            <div className="cart-full__empty">
              <p>Tu carrito está vacío.</p>
              <Link to="/shop" className="cart-full__continue">
                Ir a la tienda
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div className="cart-full__item" key={item.name}>
                <img className="cart-full__item-img" src={item.img} alt={item.name} />
                <div className="cart-full__item-info">
                  <span className="cart-full__item-name">{item.name}</span>
                  <span className="cart-full__item-price">{formatPrice(item.price)} c/u</span>
                </div>
                <div className="cart-full__item-controls">
                  <button
                    type="button"
                    className="cart-qty-btn"
                    aria-label="Disminuir cantidad"
                    onClick={() => changeQty(item.name, -1)}
                  >
                    &minus;
                  </button>
                  <span className="cart-full__item-qty">{item.qty}</span>
                  <button
                    type="button"
                    className="cart-qty-btn"
                    aria-label="Aumentar cantidad"
                    onClick={() => changeQty(item.name, 1)}
                  >
                    +
                  </button>
                </div>
                <span className="cart-full__item-subtotal">
                  {formatPrice(item.price * item.qty)}
                </span>
                <button
                  type="button"
                  className="cart-full__item-remove"
                  aria-label="Eliminar producto del carrito"
                  title="Eliminar"
                  onClick={() => removeItem(item.name)}
                >
                  &times;
                </button>
              </div>
            ))
          )}
        </section>

        <aside className="cart-full__summary">
          <h3>Resumen de compra</h3>
          <div className="cart-full__summary-rows">
            <div className="cart-full__summary-row">
              <span>Productos</span>
              <span>{totalItems}</span>
            </div>
            <div className="cart-full__summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(totals.subtotal)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="cart-full__summary-row cart-full__summary-row--discount">
                <span>Descuento pareja (-10%)</span>
                <span>-{formatPrice(totals.discount)}</span>
              </div>
            )}
            <div className="cart-full__summary-row cart-full__summary-row--total">
              <span>Total</span>
              <span>{formatPrice(totals.total)}</span>
            </div>
          </div>

          <div className="cart-full__shipping">
            <h4>Datos de envío</h4>
            <input
              type="text"
              placeholder="Nombre completo"
              value={form.nombre}
              onChange={(event) => setField('nombre', event.target.value)}
            />
            <input
              type="email"
              placeholder="Correo de contacto"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
            />
            <input
              type="text"
              placeholder="Dirección de envío"
              value={form.direccion}
              onChange={(event) => setField('direccion', event.target.value)}
            />
            <input
              type="tel"
              placeholder="Teléfono (opcional)"
              value={form.telefono}
              onChange={(event) => setField('telefono', event.target.value)}
            />
          </div>

          {cart.length > 0 && (
            <button
              type="button"
              className="cart-full__checkout-btn"
              onClick={handleCheckout}
              disabled={placing || syncing}
            >
              {placing ? 'Procesando…' : 'Finalizar compra'}
            </button>
          )}
          <Link to="/shop" className="cart-full__continue">
            ← Seguir comprando
          </Link>
        </aside>
      </main>

      {successSummary && (
        <div className="cart-success">
          <div className="cart-success__card">
            <div className="cart-success__icon">✓</div>
            <h2>¡Compra exitosa!</h2>
            <p>Tu pedido ha sido registrado correctamente.</p>
            <div className="cart-success__summary">
              <p>
                <strong>Pedido:</strong> {successSummary.number} &nbsp;·&nbsp;{' '}
                <strong>Seguimiento:</strong> {successSummary.tracking}
              </p>
              <p>
                <strong>Enviar a:</strong> {successSummary.nombre}
                <br />
                {successSummary.direccion}
                {successSummary.telefono ? ` · Tel: ${successSummary.telefono}` : ''}
              </p>
              <p className="order-summary__total">
                <strong>Total pagado:</strong> {formatPrice(successSummary.total)}
              </p>
            </div>
            <button type="button" className="cart-success__btn" onClick={handleSuccessClose}>
              Volver a la tienda
            </button>
          </div>
        </div>
      )}

      {stockErrors.length > 0 && (
        <div className="cart-success">
          <div className="cart-success__card">
            <div className="cart-success__icon cart-success__icon--error">!</div>
            <h2>Stock insuficiente</h2>
            <p className="cart-success__msg">
              {'Algunos productos de tu carrito no tienen stock suficiente:\n\n' +
                stockErrors.join('\n')}
            </p>
            <button
              type="button"
              className="cart-success__btn"
              onClick={() => setStockErrors([])}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {checkoutError && (
        <div className="cart-success">
          <div className="cart-success__card">
            <div className="cart-success__icon cart-success__icon--error">!</div>
            <h2>No se pudo procesar el pedido</h2>
            <p className="cart-success__msg">{checkoutError}</p>
            <button
              type="button"
              className="cart-success__btn"
              onClick={() => setCheckoutError(null)}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {shippingError && (
        <div className="cart-success">
          <div className="cart-success__card">
            <div className="cart-success__icon cart-success__icon--error">!</div>
            <h2>BG-Aquarium</h2>
            <p>Completa los datos de envío para continuar.</p>
            <button
              type="button"
              className="cart-success__btn"
              onClick={() => setShippingError(false)}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {loginRequired && (
        <div className="cart-success">
          <div className="cart-success__card">
            <div className="cart-success__icon cart-success__icon--error">!</div>
            <h2>Inicia sesión</h2>
            <p>Debes iniciar sesión para generar tu pedido.</p>
            <Link to="/login" className="cart-success__btn cart-success__btn--link">
              Ir a iniciar sesión
            </Link>
            <button
              type="button"
              className="cart-success__btn cart-success__btn--ghost"
              onClick={() => setLoginRequired(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </>
  )
}
