# BG Aquarium

Migración a **React + Vite** del sitio estático BG Aquarium (HTML + CSS + JS vanilla). Replica la misma funcionalidad: catálogo, carrito, login/registro, roles, historial de compras, panel admin, stock por variante y descuento por pareja.

**La SPA consume 3 microservicios backend** (Java + Spring Boot + MySQL): catálogo, pedidos y autenticación. La UI no guarda datos de negocio en el navegador: solo la sesión JWT.

## Stack

- React 19 + Vite 8 (JavaScript, sin TypeScript)
- `react-router-dom` v7
- Bootstrap 5 + `react-bootstrap`
- CSS puro global: un `.css` por componente/página, importado desde su `.jsx`
- Lint: `oxlint`
- Testing: **Jasmine + Karma** (navegador real) + React Testing Library; cobertura V8

## Microservicios consumidos

| Servicio | Responsabilidad | URL por defecto (EC2) |
| --- | --- | --- |
| **auth-service** (`BGInventory`) | Registro, login, logout, JWT, roles | `http://184.192.22.44:8080/api/v1` |
| **catalog-service** (`BG-Aquarium-CatalogService`) | Categorías, productos, variantes, stock | `http://18.204.255.205:8080/api/v1` |
| **order-service** (`Microservicio_FullStack`) | Carrito, checkout, pedidos, tracking, admin | `http://44.214.206.100:8080/api/v1` |

Configuración en `src/config.js`: cada URL se puede sobreescribir con variables de entorno de Vite (`VITE_AUTH_URL`, `VITE_CATALOG_URL`, `VITE_ORDER_URL`) al momento del build. Sin variables, se usan los valores por defecto de la tabla.

## Requisitos

- Node.js 20+ y npm
- Google Chrome instalado (Karma lo usa en modo Headless)
- Los 3 microservicios accesibles (EC2 o local)

## Scripts

```bash
npm install      # instalar dependencias
npm run dev      # servidor de desarrollo (Vite, HMR)
npm run build    # build de producción → dist/
npm run preview  # previsualizar el build de producción
npm run lint     # análisis estático (oxlint)
npm test         # pruebas unitarias (Jasmine + Karma, ejecución única)
npm run test:watch    # pruebas en modo watch
npm run test:coverage # informe de cobertura → coverage/
npm run test:e2e      # pruebas E2E (Playwright, requiere backend activo)
```

## Testing

Las pruebas unitarias corren sobre **Jasmine + Karma** en Google Chrome (Headless),
usando **React Testing Library** y `user-event` para el DOM y las interacciones.

- Suite: **132 pruebas** en 21 archivos `*.test.jsx` junto a su módulo.
- Utilidades de mock/spy compartidas: `test-support/mocks.js` (incluye `createFetchMock` para los microservicios); helper de render: `test-support/renderWithProviders.jsx`.
- Configuración de Karma: `karma.conf.cjs`.

## Estructura

```
public/
  assets/            # 36 imágenes del catálogo (servidas como /assets/...)
  favicon.svg
src/
  api/               # capa HTTP: http.js (cliente + ApiError), authApi,
                     # catalogApi, cartApi, ordersApi
  components/        # navBar, footer, productCard, productModal,
                     # categorySidebar, cartDrawer, orderCard
  contexts/          # AuthContext, CartContext, OrdersContext
  layouts/           # MainLayout (navbar + outlet + footer + drawer)
  pages/             # Home, Shop, Cart, Account, Admin, Login
  router/            # AppRouter, ProtectedRoute
  config.js          # URLs de los 3 microservicios (env con fallback)
  utils/             # pricing.js (formatPrice), stock.js (helpers puros)
  styles/            # main.css (CSS original, NO importado)
  index.css          # estilos globales base

test-support/        # mocks.js (spies, Web Storage y fetch) + renderWithProviders.jsx
karma.conf.cjs       # configuración de Jasmine + Karma
ERS.md               # Especificación de Requisitos del Software
INFORME-COBERTURA.md # Informe de cobertura de testing
```

## Persistencia en el navegador

| Clave | Storage | Contenido |
| --- | --- | --- |
| `sesionActiva` | localStorage | `{ token, user }` de la sesión JWT (sin refresh token) |
| `bg_cart` | sessionStorage | Carrito **transitorio de invitado**: se migra al order-service al iniciar sesión |

Todo lo demás vive en el backend: catálogo y stock (catalog-service), carrito y pedidos (order-service), usuarios (auth-service). Las claves heredadas `usuarios`, `bg_orders` y `bg_stock` ya no se usan (la clave legacy `usuarios` se purga automáticamente al arrancar).

## Reglas de negocio

- El **primer** usuario registrado obtiene rol `ADMIN`; el resto `USUARIO` (lo aplica auth-service).
- `/cuenta` requiere rol usuario; `/admin` requiere rol `admin` (ver `ProtectedRoute`; los roles se normalizan a minúsculas porque el backend los envía en mayúsculas).
- Descuento **-10% por pareja** (macho + hembra del mismo producto): lo calcula el `PricingService` del order-service (mismo algoritmo que `src/utils/pricing.js`, usado como fallback para el carrito de invitado).
- Stock por variante: lo informa catalog-service; el checkout reserva de forma atómica (409 con `conflicts[]` si no alcanza).
- Precios en CLP (`formatPrice` usa `es-CL`).
- Ante un **401** de cualquier microservicio se cierra la sesión (no hay refresh token).

## Notas de fidelidad respecto al original

- Imagen corregida: se usa `variante_telescopio_negro.jpg` (el original referenciaba por error `..._negra.jpg`).
- `src/styles/main.css` está copiado pero **no importado**; cada componente usa su propio CSS.
- El `body { overflow: hidden }` del login original se omitió para no romper el scroll del resto de la SPA (se conserva `translateY(-40px)` de la tarjeta).
- La página Admin muestra la dirección `"Valparaíso, Chile"`, igual que el render original tras `guard.js`.
- El buscador del navbar es funcional (navega a `/shop?q=...`); en el original el formulario no tenía lógica.
