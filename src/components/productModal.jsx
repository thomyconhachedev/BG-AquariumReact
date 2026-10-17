import { useEffect, useState } from 'react'
import { useCart } from '../contexts/CartContext'
import { useStock } from '../contexts/StockContext'
import { formatPrice } from '../utils/pricing'
import { stockRemaining } from '../utils/stock'

const SPECS = [
  ['Origen', 'origin'],
  ['Tamaño', 'size'],
  ['Dificultad', 'difficulty'],
  ['Temperatura', 'temp'],
  ['pH', 'ph'],
  ['Alimentación', 'food'],
  ['Compatibilidad', 'compat'],
]

const GENDERS = ['Macho', 'Hembra', 'Pareja']

export default function ProductModal({ product, onClose }) {
  const { stock } = useStock()
  const { cart, addToCart } = useCart()

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0
  const [variantIndex, setVariantIndex] = useState(0)
  const [gender, setGender] = useState('Macho')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const selectedVariant = hasVariants ? product.variants[variantIndex] : null
  const perUnit = gender === 'Pareja' ? 2 : 1

  const variantStock = hasVariants ? stock[selectedVariant.id] ?? 0 : 0
  const remaining = hasVariants ? stockRemaining(stock, cart, selectedVariant.id) : Infinity
  const maxQty = hasVariants ? Math.floor(remaining / perUnit) : null

  const basePrice = hasVariants ? selectedVariant.price : product.price
  const unitPrice = hasVariants && gender === 'Pareja' ? Math.round(basePrice * 2 * 0.9) : basePrice
  const totalPrice = unitPrice * qty

  const need = perUnit * qty
  let addLabel = 'Añadir al carrito'
  let stockLabel = ''
  let stockOutOfStock = false
  if (hasVariants) {
    if (variantStock <= 0) {
      addLabel = 'Agotado'
      stockLabel = 'Agotado'
      stockOutOfStock = true
    } else if (remaining < need) {
      addLabel = 'Agotado'
      stockLabel = `Solo quedan ${remaining} disponible${remaining === 1 ? '' : 's'}`
      stockOutOfStock = true
    } else {
      stockLabel = `Stock: ${variantStock}`
    }
  }
  const addDisabled = hasVariants && (variantStock <= 0 || remaining < need)

  const handleAdd = () => {
    if (hasVariants && stockRemaining(stock, cart, selectedVariant.id) < perUnit * qty) return
    if (hasVariants && gender === 'Pareja') {
      addToCart({
        name: `${product.name} (${selectedVariant.label}) - Macho`,
        price: selectedVariant.price,
        img: selectedVariant.img,
        variantId: selectedVariant.id,
        qty,
      })
      addToCart({
        name: `${product.name} (${selectedVariant.label}) - Hembra`,
        price: selectedVariant.price,
        img: selectedVariant.img,
        variantId: selectedVariant.id,
        qty,
      })
    } else if (hasVariants) {
      addToCart({
        name: `${product.name} (${selectedVariant.label}) - ${gender}`,
        price: selectedVariant.price,
        img: selectedVariant.img,
        variantId: selectedVariant.id,
        qty,
      })
    } else {
      addToCart({
        name: product.name,
        price: product.price,
        img: product.img,
        variantId: null,
        qty,
      })
    }
    onClose()
  }

  const increment = () => {
    if (maxQty !== null && qty >= maxQty) return
    setQty((value) => value + 1)
  }
  const decrement = () => setQty((value) => (value > 1 ? value - 1 : value))

  return (
    <div className="product-modal">
      <div className="product-modal__backdrop" onClick={onClose} />
      <div className="product-modal__content">
        <button
          type="button"
          className="product-modal__close"
          aria-label="Cerrar detalle del producto"
          onClick={onClose}
        >
          &times;
        </button>
        <div className="product-modal__left">
          <img src={selectedVariant ? selectedVariant.img : product.img} alt={product.name} />
        </div>
        <div className="product-modal__right">
          <h2>{product.name}</h2>
          <p className="product-modal__desc">{product.desc}</p>

          <div className="product-modal__specs">
            {SPECS.map(([label, key]) =>
              product[key] ? (
                <div className="product-modal__spec" key={key}>
                  <span className="product-modal__spec-label">{label}</span>
                  <span className="product-modal__spec-value">{product[key]}</span>
                </div>
              ) : null
            )}
          </div>

          {hasVariants && (
            <>
              <h4>Variantes</h4>
              <div className="product-modal__variants">
                {product.variants.map((variant, index) => (
                  <button
                    type="button"
                    key={variant.id}
                    className={`product-modal__variant${index === variantIndex ? ' selected' : ''}`}
                    onClick={() => {
                      setVariantIndex(index)
                      setQty(1)
                    }}
                  >
                    {variant.label}
                  </button>
                ))}
              </div>

              <h4>Género</h4>
              <div className="product-modal__gender" style={{ marginTop: 0 }}>
                {GENDERS.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={`product-modal__gender-btn${option === gender ? ' selected' : ''}`}
                    onClick={() => {
                      setGender(option)
                      setQty(1)
                    }}
                  >
                    {option === 'Pareja' ? 'Pareja (Macho + Hembra)' : option}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="product-modal__price">{formatPrice(totalPrice)}</div>

          <div className="product-modal__qty">
            <button
              type="button"
              className="product-modal__qty-btn"
              aria-label="Disminuir cantidad"
              disabled={qty <= 1}
              onClick={decrement}
            >
              -
            </button>
            <span className="product-modal__qty-num">{qty}</span>
            <button
              type="button"
              className="product-modal__qty-btn"
              aria-label="Aumentar cantidad"
              disabled={maxQty !== null && qty >= maxQty}
              onClick={increment}
            >
              +
            </button>
          </div>

          <p
            className={`product-modal__stock${stockOutOfStock ? ' product-modal__stock--agotado' : ''}`}
          >
            {stockLabel}
          </p>
          <button type="button" className="product-modal__add" disabled={addDisabled} onClick={handleAdd}>
            {addLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
