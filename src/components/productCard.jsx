import { formatPrice } from '../utils/pricing'

export default function ProductCard({ product, onOpen }) {
  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0
  // El backend calcula soldOut (todas las variantes en stock 0) y envía el
  // stock real por variante: ya no hay stock aleatorio en sessionStorage.
  const soldOut = product.soldOut === true
  const prices = hasVariants ? product.variants.map((v) => v.price).filter((p) => p != null) : []
  const priceLabel = hasVariants
    ? `Desde ${formatPrice(Math.min(...prices))}`
    : formatPrice(product.price)

  return (
    <div className="product-card js-product-open" onClick={() => onOpen(product)}>
      <img
        src={product.img}
        alt={product.name}
        className={`product-card__img${soldOut ? ' product-card__img--agotado' : ''}`}
      />
      {soldOut && <span className="product-card__soldout">Agotado</span>}
      <h3 className="product-card__name">{product.name}</h3>
      <p className="product-card__price">{priceLabel}</p>
    </div>
  )
}
