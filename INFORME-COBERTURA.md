# Informe de Cobertura de Testing
## Proyecto: BG Aquarium (SPA React) — Evaluación Parcial N° 2

| Campo | Valor |
| --- | --- |
| **Fecha de ejecución** | Octubre 2026 |
| **Framework de pruebas** | Jasmine (jasmine-core) + Karma |
| **Navegador** | Google Chrome 155 (Headless) |
| **Bundler de pruebas** | esbuild (preprocessor de Karma) |
| **Utilidades DOM** | React Testing Library + user-event |
| **Motor de cobertura** | V8 (`@vitest/coverage-v8`) |
| **Resultado** | **123 pruebas / 123 exitosas (100%)** |
| **Cobertura global (statements)** | **93,89%** |

---

## 1. Resumen ejecutivo
El proyecto cuenta con una suite de **123 pruebas unitarias** distribuidas en **22 archivos** `*.test.jsx`, ejecutadas en un navegador real mediante **Jasmine + Karma**. Todas las pruebas pasan (123/123). La cobertura global de sentencias es **93,89%**, con **todas** las capas por encima del 80%: utilidades (~95%), componentes (95,93%), contextos (92,3%), páginas (94,73%) y router (100%). Se parte de un 43,73% inicial y se supera ampliamente el objetivo del **80%**.

---

## 2. Entorno de testing

| Herramienta | Rol |
| --- | --- |
| **Karma** | Test runner: abre un navegador real, sirve y ejecuta los tests |
| **Jasmine** | Framework de aserciones (`describe`, `it`, `expect`) |
| **karma-esbuild** | Preprocesa el JSX de los tests con esbuild antes de servirlos |
| **@testing-library/react** | Renderiza componentes y consulta el DOM |
| **@testing-library/user-event** | Simula interacciones reales del usuario (escritura, clic) |
| **@vitest/coverage-v8** | Recolecta la cobertura V8 y genera el reporte |

### Comandos
```bash
npm test              # ejecuta la suite en Karma + Chrome Headless (una vez)
npm run test:watch    # modo watch (desarrollo)
npm run test:coverage # genera el informe de cobertura en ./coverage
```

### Artefactos generados en `./coverage/`
- `index.html` — reporte navegable (HTML).
- `lcov.info` — formato LCOV (para herramientas externas/CI).
- `coverage-summary.json` — resumen por archivo (fuente de este informe).

---

## 3. Metodología
1. **Aislamiento de dependencias:** utilidades de mock propias (`test-support/mocks.js`) compatibles con Jasmine y con Vitest:
   - `createSpy()` — espía/reemplaza callbacks (ej. `onClose` del modal, `window.alert`).
   - `createStorageMock()` — mock en memoria de `localStorage`/`sessionStorage` para probar la lógica de los contextos sin depender del navegador.
2. **Interacción real:** los tests de flujo (búsqueda, apertura del carrito, compra) usan `user-event` y `fireEvent` sobre el DOM real.
3. **Helper de render:** `test-support/renderWithProviders.jsx` envuelve cada página con todos los providers y un `MemoryRouter`, permitiendo montar rutas completas en aislamiento.
4. **Verificación de estado y persistencia:** además del render, los tests leen de vuelta `sessionStorage`/`localStorage` para validar la persistencia.
5. **Ejecución:** Karma levanta Chrome Headless, esbuild compila cada archivo de test y Jasmine reporta resultados; en paralelo, V8 recolecta la cobertura para el informe.

---

## 4. Resultados por capa

### 4.1 Utilidades (lógica de negocio pura) — **95%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/utils/pricing.js` | 95,83% | 90% | 100% | 100% |
| `src/utils/stock.js` | 93,33% | 83,33% | 100% | 100% |

### 4.2 Componentes — **95,93%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/components/cartDrawer.jsx` | **100%** | 100% | 100% | 100% |
| `src/components/categorySidebar.jsx` | **100%** | 75% | 100% | 100% |
| `src/components/footer.jsx` | **100%** | 100% | 100% | 100% |
| `src/components/productCard.jsx` | **100%** | 100% | 100% | 100% |
| `src/components/orderCard.jsx` | **100%** | 76,92% | 100% | 100% |
| `src/components/productModal.jsx` | 93,75% | 90,76% | 85,71% | 100% |
| `src/components/navBar.jsx` | 92,85% | 75% | 100% | 100% |

### 4.3 Contextos — **92,3%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/contexts/StockContext.jsx` | 96,87% | 60% | 100% | 96,55% |
| `src/contexts/CartContext.jsx` | 95,55% | 66,66% | 100% | 94,59% |
| `src/contexts/OrdersContext.jsx` | 92,59% | 75% | 100% | 91,66% |
| `src/contexts/AuthContext.jsx` | 87,69% | 83,87% | 91,66% | 88,52% |

### 4.4 Páginas — **94,73%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/pages/Account.jsx` | **100%** | 100% | 100% | 100% |
| `src/pages/Admin.jsx` | **100%** | 100% | 100% | 100% |
| `src/pages/Home.jsx` | **100%** | 100% | 100% | 100% |
| `src/pages/Shop.jsx` | **100%** | 100% | 100% | 100% |
| `src/pages/Login.jsx` | 95,34% | 100% | 90% | 95,34% |
| `src/pages/Cart.jsx` | 91,54% | 82,22% | 86,95% | 92,3% |

### 4.5 Router y layout
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/router/ProtectedRoute.jsx` | **100%** | 100% | 100% | 100% |
| `src/router/AppRouter.jsx` | **100%** | 50% | 100% | 100% |
| `src/layouts/MainLayout.jsx` | 66,66% | 25% | 100% | 66,66% |

### 4.6 Total
```
All files         |  93,89 |  85,66 |  95,59 |  95,24
```
> Comparativa: **43,73% → 93,89%** en statements (+50,16 puntos).

---

## 5. Detalle de la suite (123 pruebas en 22 archivos)

| Archivo | N.º | Qué verifica |
| --- | --- | --- |
| `src/utils/pricing.test.jsx` | 7 | `formatPrice` (CLP), `getProductKey`, `computePricing` (descuento por pareja, carrito vacío) |
| `src/utils/stock.test.jsx` | 6 | `buildDefaultStock`, `countVariantInCart`, `stockRemaining`, `isProductSoldOut` |
| `src/components/OrderCard.test.jsx` | 10 | Render condicional (`showUser`), número/fecha, envío, total, descuento, estado |
| `src/components/NavBar.test.jsx` | 8 | Logo, enlaces, badge; **interacción**: búsqueda → `/shop?q=` y apertura del `CartDrawer` |
| `src/components/ProductCard.test.jsx` | 4 | Nombre, precio, disponibilidad y producto sin variantes |
| `src/components/ProductModal.test.jsx` | 14 | Backdrop, Escape (spy + cleanup), géneros, variantes, cantidad, añadir al carrito y estados de stock |
| `src/components/CartDrawer.test.jsx` | 9 | Vacío, hidratación, cantidades, descuento, cierre por botón/overlay y enlace de checkout |
| `src/components/Footer.test.jsx` | 2 | Copyright y enlaces `mailto:` |
| `src/components/CategorySidebar.test.jsx` | 3 | Render de categorías, hash de enlaces y scroll-spy |
| `src/contexts/AuthContext.test.jsx` | 5 | **`localStorage` mockeado**: rol admin, validaciones y login |
| `src/contexts/CartContext.test.jsx` | 6 | `addToCart`, combinar ítems, `changeQty`, `removeItem`, `clearCart`, totales e hidratación |
| `src/contexts/StockContext.test.jsx` | 5 | Stock por defecto, `setStock`, `decrementStock` (no negativo), `hasEnough` |
| `src/contexts/OrdersContext.test.jsx` | 5 | `addOrder` (éxito/error), orden de pedidos, `getOrdersByEmail`, `getAllOrders` |
| `src/pages/Home.test.jsx` | 3 | Hero, secciones y tarjetas (categorías/ventajas/stats/testimonios) |
| `src/pages/Shop.test.jsx` | 5 | Catálogo, resultados de búsqueda, estado vacío y apertura/cierre del modal |
| `src/pages/Cart.test.jsx` | 7 | Vacío, totales/descuento, cantidades, validaciones y flujo completo de compra |
| `src/pages/Login.test.jsx` | 8 | Login/registro, errores y redirección por rol (`/cuenta` vs `/admin`) |
| `src/pages/Account.test.jsx` | 3 | Datos de cuenta, historial filtrado por email y logout |
| `src/pages/Admin.test.jsx` | 3 | Historial general, `showUser` y logout |
| `src/router/ProtectedRoute.test.jsx` | 4 | Redirección sin sesión, rol incorrecto y render con rol correcto |
| `src/router/AppRouter.test.jsx` | 5 | Render por ruta, `document.title` y rutas protegidas |
| `src/App.test.jsx` | 1 | Montaje completo con todos los providers (NavBar + Home + Footer) |

---

## 6. Uso de mocks y spies

| Test | Dependencia aislada | Técnica |
| --- | --- | --- |
| `ProductModal` | callback `onClose` | `createSpy()` (conteo de llamadas) |
| `Cart` | `window.alert` | `createSpy()` sobre alert |
| `AuthContext` / `OrdersContext` | `window.localStorage` | `createStorageMock()` + `Object.defineProperty` |
| `CartContext` / `StockContext` | `sessionStorage` | Verificación de lectura/escritura real |
| Páginas | Navegación y contexto | `renderWithProviders` + `MemoryRouter` |

---

## 7. Análisis

### Fortalezas
- **Todas las capas superan el 80%**: utilidades 95%, componentes 95,93%, contextos 92,3%, páginas 94,73% y router 100%.
- **Flujos completos cubiertos**: compra end-to-end (validación de stock, creación de pedido, descuento de stock, vaciado del carrito y navegación).
- **Pruebas de comportamiento**, no solo de render (Escape, backdrop, scroll-spy, redirecciones por rol).
- **Uso real de mocks/spies** para aislar Web Storage, callbacks y `alert`.
- **Suite rápida y determinista**: ~0,8 s en Karma; 123/123 exitosas de forma repetida.

### Áreas de mejora (gaps menores)
| Gap | Impacto | Acción propuesta |
| --- | --- | --- |
| `MainLayout.jsx` (ScrollToHash con `#hash`) al 66% | Bajo | Test de scroll a ancla `#nosotros`/`#feedback` |
| Ramas en `CartContext` (66%) y `StockContext` (60%) | Bajo | Edge cases de `catch` de storage |
| `AppRouter` branch (50%) | Bajo | Ruta desconocida (fallback de título) |

### Conclusión
La suite cumple y supera ampliamente el requisito de "al menos 10 pruebas unitarias" (123 pruebas) y eleva la cobertura global de **43,73% a 93,89%**, con todas las capas por encima del 80%. El proyecto queda en condiciones óptimas para la evaluación y con una base sólida para prevenir regresiones.

---

_Informe generado a partir de `coverage/coverage-summary.json`._
