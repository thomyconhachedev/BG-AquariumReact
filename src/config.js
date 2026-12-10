// Configuración de los microservicios backend.
//
// Cada servicio corre en su propio host (todos en el puerto 8080):
//   - auth-service     → BGInventory
//   - catalog-service  → BG-Aquarium-CatalogService
//   - order-service    → Microservicio_FullStack
//
// Las variables VITE_* se inyectan en tiempo de build (Vite). Si no existen
// (entorno local sin .env), se usan las URLs por defecto de EC2, de modo que
// la app funciona out of the box y el build para S3 solo requiere definir
// las variables si algún día cambian.
function trimUrl(value) {
  return String(value || '').replace(/\/+$/, '')
}

function fromEnv(...names) {
  const env =
    typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : undefined
  for (const name of names) {
    const value = env?.[name]
    if (value) return trimUrl(value)
  }
  return ''
}

// VITE_API_URL (histórica, usada por los E2E) apunta al auth-service: se
// acepta como fallback de VITE_AUTH_URL para no romper la suite existente.
export const AUTH_URL = fromEnv('VITE_AUTH_URL', 'VITE_API_URL') || 'http://184.192.22.44:8080/api/v1'
export const CATALOG_URL = fromEnv('VITE_CATALOG_URL') || 'http://18.204.255.205:8080/api/v1'
export const ORDER_URL = fromEnv('VITE_ORDER_URL') || 'http://44.214.206.100:8080/api/v1'
