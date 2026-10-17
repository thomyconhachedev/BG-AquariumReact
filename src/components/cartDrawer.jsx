import { Link } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { computePricing, formatPrice } from '../utils/pricing'
import './cartDrawer.css'

export default function CartDrawer() {
  const { cart, isOpen, setIsOpen, changeQty } = useCart()
  const pricing = computePricing(cart)
  const close = () => setIsOpen(false)

  return (
    <div className={isOpen ? 'cart-open' : ''}>
      <div className="cart-overlay" onClick={close} />
      <aside className="cart-drawer" aria-hidden={!isOpen}>
        <div className="cart-drawer__header">
          <h3>Tu carrito</h3>
          <button type="button" className="cart-drawer__close" aria-label="Cerrar carrito" onClick={close}>
            &times;
          </button>
        </div>

        <div className="cart-items">
          {cart.length === 0 ? (
            <p className="cart-empty">Tu carrito está vacío.</p>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.name}>
                <div className="cart-item__info">
                  <p className="cart-item__name">{item.name}</p>
                  <p className="cart-item__sub">{formatPrice(item.price * item.qty)}</p>
                </div>
                <div className="cart-item__actions">
                  <button
                    type="button"
                    className="cart-qty-btn"
                    aria-label="Disminuir cantidad"
                    onClick={() => changeQty(item.name, -1)}
                  >
                    &minus;
                  </button>
                  <span className="cart-item__qty">{item.qty}</span>
                  <button
                    type="button"
                    className="cart-qty-btn"
                    aria-label="Aumentar cantidad"
                    onClick={() => changeQty(item.name, 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="cart-drawer__footer">
          {pricing.discount > 0 && (
            <div className="cart-drawer__discount">
              <span>Descuento pareja (-10%)</span>
              <span>-{formatPrice(pricing.discount)}</span>
            </div>
          )}
          <div className="cart-drawer__total">
            <span>Total:</span>
            <span>{formatPrice(pricing.total)}</span>
          </div>
          <Link to="/carrito" className="cart-drawer__checkout" onClick={close}>
            Finalizar compra
          </Link>
          {cart.length > 0 && (
            <Link to="/carrito" className="cart-drawer__full-btn" onClick={close}>
              Ver carrito completo
            </Link>
          )}
        </div>
      </aside>
    </div>
  )
}
