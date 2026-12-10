import { useEffect, useState } from 'react'
import { useCart } from '../contexts/CartContext'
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

// El backend siempre envía al menos una variante (los productos simples
// traen una única variante 'Única'): solo hay selector de variantes cuando
// hay más de una opción real.
function hasVariantChoice(product) {
  const variants = Array.isArray(product.variants) ? product.variants : []
  if (variants.length === 0) return false
  if (variants.length === 1 && variants[0].label === 'Única') return false
  return true
}

// Mapa { variantId: stock } con el stock real que informa catalog-service.
function buildStockMap(product) {
  const map = {}
  for (const variant of product.variants ?? []) {
    map[variant.id] = typeof variant.stock === 'number' ? variant.stock : 0
  }
  return map
}

export default function ProductModal({ product, onClose }) {
  const { cart, addToCart } = useCart()

  const hasVariants = hasVariantChoice(product)
  const singleVariant = !hasVariants && (product.variants?.length ?? 0) > 0
  const [variantIndex, setVariantIndex] = useState(0)
  const [gender, setGender] = useState('Macho')
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const selectedVariant = hasVariants ? product.variants[variantIndex] : null
  const perUnit = gender === 'Pareja' ? 2 : 1

  const stockMap = buildStockMap(product)
  const variantStock = selectedVariant ? (stockMap[selectedVariant.id] ?? 0) : 0
  const remaining = selectedVariant ? stockRemaining(stockMap, cart, selectedVariant.id) : Infinity
  const maxQty = selectedVariant ? Math.floor(remaining / perUnit) : null

  const basePrice = selectedVariant
    ? selectedVariant.price
    : (product.price ?? product.variants?.[0]?.price)
  const unitPrice = hasVariants && gender === 'Pareja' ? Math.round(basePrice * 2 * 0.9) : basePrice
  const totalPrice = unitPrice * qty

  const need = perUnit * qty
  let addLabel = 'Añadir al carrito'
  let stockLabel = ''
  let stockOutOfStock = false
  if (selectedVariant) {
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
  const addDisabled = adding || (selectedVariant && (variantStock <= 0 || remaining < need))

  const handleAdd = async () => {
    if (selectedVariant && stockRemaining(stockMap, cart, selectedVariant.id) < perUnit * qty) return
    setAdding(true)
    try {
      let result
      if (hasVariants && gender === 'Pareja') {
        // La pareja se agrega como dos ítems (Macho + Hembra): el descuento
        // del 10% lo calcula el order-service al emparejarlos.
        result = await addToCart({
          name: `${product.name} (${selectedVariant.label}) - Macho`,
          price: selectedVariant.price,
          img: selectedVariant.img,
          variantId: selectedVariant.id,
          qty,
        })
        if (result.success) {
          result = await addToCart({
            name: `${product.name} (${selectedVariant.label}) - Hembra`,
            price: selectedVariant.price,
            img: selectedVariant.img,
            variantId: selectedVariant.id,
            qty,
          })
        }
      } else if (hasVariants) {
        result = await addToCart({
          name: `${product.name} (${selectedVariant.label}) - ${gender}`,
          price: selectedVariant.price,
          img: selectedVariant.img,
          variantId: selectedVariant.id,
          qty,
        })
      } else {
        // Producto sin variantes: se envía la variante única 'Única' (si la
        // hay) para que el backend valide precio y stock de forma autoritativa.
        const fallbackVariant = singleVariant ? product.variants[0] : null
        result = await addToCart({
          name: product.name,
          price: basePrice,
          img: fallbackVariant?.img ?? product.img,
          variantId: fallbackVariant?.id ?? null,
          qty,
        })
      }
      if (result?.success !== false) {
        onClose()
      }
    } finally {
      setAdding(false)
    }
  }

  const increment = () => {
    if (maxQty !== null && qty >= maxQty) return
    setQty((value) => value + 1)
  }
  const decrement = () => setQty((value) => (value > 1 ? value - 1 : 1))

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
