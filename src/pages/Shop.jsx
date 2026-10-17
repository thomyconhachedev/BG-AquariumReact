import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORIES, PRODUCTS, getProductsByCategory } from '../data/products'
import CategorySidebar from '../components/categorySidebar'
import ProductCard from '../components/productCard'
import ProductModal from '../components/productModal'
import './Shop.css'

export default function Shop() {
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [searchParams] = useSearchParams()

  const query = (searchParams.get('q') || '').trim()
  const normalized = query.toLowerCase()

  const results = normalized
    ? PRODUCTS.filter(
        (product) =>
          product.name.toLowerCase().includes(normalized) ||
          product.desc.toLowerCase().includes(normalized) ||
          product.category.toLowerCase().includes(normalized),
      )
    : null

  return (
    <div className="shop-layout">
      {results === null ? (
        <>
          <CategorySidebar categories={CATEGORIES} />
          <div className="product-list-wrapper">
            {CATEGORIES.map((category) => (
              <section key={category.id} id={category.id}>
                <h2 className="tituloshop">{category.title}</h2>
                <div className="product-list">
                  {getProductsByCategory(category.id).map((product) => (
                    <ProductCard key={product.id} product={product} onOpen={setSelectedProduct} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="shop-search">
          <h2 className="tituloshop">Resultados para “{query}”</h2>
          <p className="shop-search__count">
            {results.length} producto{results.length === 1 ? '' : 's'} encontrado
            {results.length === 1 ? '' : 's'}
          </p>
          {results.length > 0 ? (
            <div className="product-list">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} onOpen={setSelectedProduct} />
              ))}
            </div>
          ) : (
            <p className="shop-search__empty">No encontramos productos para tu búsqueda.</p>
          )}
          <Link to="/shop" className="shop-search__clear">
            Ver todo el catálogo
          </Link>
        </div>
      )}

      {selectedProduct && (
        <ProductModal
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  )
}
