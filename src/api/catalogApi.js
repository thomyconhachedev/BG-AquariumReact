// Capa de acceso al catalog-service (catálogo, variantes y stock).
// Todos los endpoints de lectura son públicos; el CRUD es solo admin.
import { catalogRequest } from './http'

function buildQuery(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value).trim())
    }
  })
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const catalogApi = {
  // GET /categories/list → [{ id, title }]
  getCategories: () => catalogRequest('/categories/list'),

  // GET /products/list?category=&q= → [{ ...product, variants, soldOut }]
  getProducts: ({ category, q } = {}) => catalogRequest(`/products/list${buildQuery({ category, q })}`),

  // GET /products/{id} → producto con variantes y stock.
  getProduct: (id) => catalogRequest(`/products/${encodeURIComponent(id)}`),
}
