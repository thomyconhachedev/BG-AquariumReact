import { useStock } from '../contexts/StockContext'
import { formatPrice } from '../utils/pricing'
import { isProductSoldOut } from '../utils/stock'

export default function ProductCard({ product, onOpen }) {
  const { stock } = useStock()

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0
  const soldOut = hasVariants && isProductSoldOut(product.variants, stock)
  const priceLabel = hasVariants
    ? `Desde ${formatPrice(product.variants[0].price)}`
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
