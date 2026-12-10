import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { catalogApi } from '../api/catalogApi'
import CategorySidebar from '../components/categorySidebar'
import ProductCard from '../components/productCard'
import ProductModal from '../components/productModal'
import './Shop.css'

// Agrupa los productos planos que devuelve GET /products por categoryId,
// en el mismo orden en que llegan las categorías de GET /categories.
function groupByCategory(categories, products) {
  return categories.map((category) => ({
    ...category,
    products: products.filter((product) => product.categoryId === category.id),
  }))
}

export default function Shop() {
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchParams] = useSearchParams()

  const query = (searchParams.get('q') || '').trim()

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    const load = async () => {
      try {
        if (query) {
          // Búsqueda server-side: el backend filtra por nombre, descripción
          // y categoría (LIKE %q%).
          const results = await catalogApi.getProducts({ q: query })
          if (!cancelled) setProducts(Array.isArray(results) ? results : [])
        } else {
          const [categoryList, productList] = await Promise.all([
            catalogApi.getCategories(),
            catalogApi.getProducts(),
          ])
          if (!cancelled) {
            setCategories(Array.isArray(categoryList) ? categoryList : [])
            setProducts(Array.isArray(productList) ? productList : [])
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'No se pudo cargar el catálogo')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [query])

  if (loading) {
    return (
      <div className="shop-layout">
        <p className="shop-search__empty">Cargando catálogo…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="shop-layout">
        <p className="shop-search__empty">{error}</p>
      </div>
    )
  }

  const sections = groupByCategory(categories, products)

  return (
    <div className="shop-layout">
      {query === '' ? (
        <>
          <CategorySidebar categories={categories} />
          <div className="product-list-wrapper">
            {sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2 className="tituloshop">{section.title}</h2>
                <div className="product-list">
                  {section.products.map((product) => (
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
            {products.length} producto{products.length === 1 ? '' : 's'} encontrado
            {products.length === 1 ? '' : 's'}
          </p>
          {products.length > 0 ? (
            <div className="product-list">
              {products.map((product) => (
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
