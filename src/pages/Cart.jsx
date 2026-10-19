import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useStock } from '../contexts/StockContext'
import { useOrders } from '../contexts/OrdersContext'
import { useAuth } from '../contexts/AuthContext'
import { computePricing, formatPrice } from '../utils/pricing'
import './Cart.css'

const pad = (value, size) => String(value).padStart(size, '0')

export default function Cart() {
  const { cart, changeQty, removeItem, clearCart } = useCart()
  const { stock, decrementStock } = useStock()
  const { orders, addOrder } = useOrders()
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

  const pricing = computePricing(cart)
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0)

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const validateStock = () => {
    const errors = []
    const seen = {}
    cart.forEach((item) => {
      if (!item.variantId || seen[item.variantId]) return
      seen[item.variantId] = true
      const totalInCart = cart.reduce(
        (sum, i) => (i.variantId === item.variantId ? sum + i.qty : sum),
        0
      )
      const avail = stock[item.variantId] ?? 0
      if (totalInCart > avail) {
        errors.push(
          `${item.name.replace(/ - (Macho|Hembra)$/, '')}: disponible ${avail}, pediste ${totalInCart}`
        )
      }
    })
    return errors
  }

  const buildOrder = (number) => {
    const now = new Date()
    return {
      number,
      tracking: `SEG-${pad(number, 4)}`,
      emailUsuario: user.email,
      nombreCliente: form.nombre.trim() || user.nombre,
      direccion: form.direccion.trim(),
      telefono: form.telefono.trim(),
      date: `${now.toLocaleDateString('es-CL')} ${now.toLocaleTimeString('es-CL', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      items: cart.map((item) => ({ name: item.name, qty: item.qty, price: item.price })),
      total: pricing.total,
      discount: pricing.discount,
      itemsCount: totalItems,
      status: 'En proceso',
    }
  }

  const handleCheckout = () => {
    const errors = validateStock()
    if (errors.length > 0) {
      setStockErrors(errors)
      return
    }
    if (!form.nombre.trim() || !form.email.trim() || !form.direccion.trim()) {
      setShippingError(true)
      return
    }
    const number = orders.length + 1
    setSuccessSummary({
      number,
      tracking: `SEG-${pad(number, 4)}`,
      nombre: form.nombre.trim(),
      direccion: form.direccion.trim(),
      telefono: form.telefono.trim(),
      total: pricing.total,
    })
  }

  const handleSuccessClose = () => {
    setSuccessSummary(null)

    if (cart.length > 0) {
      const errors = validateStock()
      if (errors.length > 0) {
        setStockErrors(errors)
        return
      }
      if (!user) {
        setLoginRequired(true)
        return
      }
      addOrder(buildOrder(orders.length + 1))
      cart.forEach((item) => {
        if (item.variantId) decrementStock(item.variantId, item.qty)
      })
      clearCart()
    }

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
              <span>{formatPrice(pricing.subtotal)}</span>
            </div>
            {pricing.discount > 0 && (
              <div className="cart-full__summary-row cart-full__summary-row--discount">
                <span>Descuento pareja (-10%)</span>
                <span>-{formatPrice(pricing.discount)}</span>
              </div>
            )}
            <div className="cart-full__summary-row cart-full__summary-row--total">
              <span>Total</span>
              <span>{formatPrice(pricing.total)}</span>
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
            <button type="button" className="cart-full__checkout-btn" onClick={handleCheckout}>
              Finalizar compra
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
                <strong>Pedido:</strong> #{pad(successSummary.number, 3)} &nbsp;·&nbsp;{' '}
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
              {'Algunos peces de tu carrito no tienen stock suficiente:\n\n' +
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
