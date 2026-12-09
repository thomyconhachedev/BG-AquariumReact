# Informe de Cobertura de Testing
## Proyecto: BG Aquarium (SPA React) — Evaluación Final Transversal

| Campo | Valor |
| --- | --- |
| **Fecha de ejecución** | 09 de diciembre de 2026 |
| **Framework de pruebas** | Jasmine (jasmine-core 7.0.2) + Karma 6.4.4 |
| **Navegador** | Google Chrome 159 (Headless) |
| **Bundler de pruebas** | esbuild (preprocessor de Karma) |
| **Utilidades DOM** | React Testing Library + user-event |
| **Motor de cobertura** | V8 (`@vitest/coverage-v8`) |
| **Resultado** | **132 pruebas / 132 exitosas (100%)** |
| **Cobertura global (statements)** | **87,44%** |
| **Cobertura global (líneas)** | **90,26%** |

---

## 1. Resumen ejecutivo
El proyecto cuenta con una suite de **132 pruebas unitarias** distribuidas en **21 archivos** `*.test.jsx`, ejecutadas en un navegador real mediante **Jasmine + Karma**. Todas las pruebas pasan (132/132).

La cobertura global alcanza **87,44% en sentencias** y **90,26% en líneas**, con las ramas en 75,91% y las funciones en 88,99%. Por capas, se destaca el **router (100%)**, **páginas (94,59%)**, **componentes (94,67%)** y **utilidades (89,58%)**.

| Métrica | Total | Cubierto |
| --- | --- | --- |
| Statements | 749 | 655 (**87,44%**) |
| Lines | 678 | 612 (**90,26%**) |
| Functions | 209 | 186 (**88,99%**) |
| Branches | 548 | 416 (**75,91%**) |

Se supera ampliamente el requisito mínimo del enunciado (*"al menos 10 pruebas unitarias"*), con una suite **13 veces superior** a ese umbral.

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
   - `createFetchMock()` — mock de `fetch` por método+URL con registro de llamadas, para las pruebas de la capa de API.
2. **Interacción real:** los tests de flujo (búsqueda, apertura del carrito, compra) usan `user-event` y `fireEvent` sobre el DOM real.
3. **Helper de render:** `test-support/renderWithProviders.jsx` envuelve cada página con todos los providers y un `MemoryRouter`, permitiendo montar rutas completas en aislamiento.
4. **Verificación de estado y persistencia:** además del render, los tests leen de vuelta `sessionStorage`/`localStorage` para validar la persistencia.
5. **Ejecución:** Karma levanta Chrome Headless, esbuild compila cada archivo de test y Jasmine reporta resultados; en paralelo, V8 recolecta la cobertura para el informe.

---

## 4. Resultados por capa

### 4.1 `src/utils` — lógica de negocio pura — **89,58%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/utils/pricing.js` | **100%** | 100% | 100% | 100% |
| `src/utils/stock.js` | 90% | 75% | 100% | 100% |
| `src/utils/jwt.js` | 71,42% | 62,50% | 100% | 90,90% |
| **Subtotal** | **89,58%** | **80,00%** | **100%** | **97,50%** |

### 4.2 `src/components` — **94,67%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/components/cartDrawer.jsx` | **100%** | 100% | 100% | 100% |
| `src/components/categorySidebar.jsx` | **100%** | 75% | 100% | 100% |
| `src/components/footer.jsx` | **100%** | 100% | 100% | 100% |
| `src/components/productCard.jsx` | **100%** | 100% | 100% | 100% |
| `src/components/productModal.jsx` | 93,90% | 80,43% | 87,50% | 100% |
| `src/components/navBar.jsx` | 92,85% | 83,33% | 100% | 100% |
| `src/components/orderCard.jsx` | 88,88% | 66,66% | 100% | 100% |
| **Subtotal** | **94,67%** | **78,31%** | **95,45%** | **100%** |

### 4.3 `src/contexts` — **81,64%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/contexts/AuthContext.jsx` | 92,30% | 79,59% | 100% | 91,95% |
| `src/contexts/OrdersContext.jsx` | 88,63% | 73,91% | 83,33% | 94,59% |
| `src/contexts/CartContext.jsx` | 71,07% | 50% | 92,85% | 73,33% |
| **Subtotal** | **81,64%** | **64,29%** | **92,98%** | **83,84%** |

### 4.4 `src/pages` — **94,59%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/pages/Account.jsx` | **100%** | 100% | 100% | 100% |
| `src/pages/Home.jsx` | **100%** | 100% | 100% | 100% |
| `src/pages/Shop.jsx` | **100%** | 76,47% | 100% | 100% |
| `src/pages/Admin.jsx` | 96,15% | 90,90% | 100% | 95,83% |
| `src/pages/Login.jsx` | 95,34% | 96,15% | 90% | 95,34% |
| `src/pages/Cart.jsx` | 87,93% | 83,67% | 80% | 90,56% |
| **Subtotal** | **94,59%** | **86,13%** | **90,91%** | **95,43%** |

### 4.5 `src/router` y `src/layouts`
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/router/AppRouter.jsx` | **100%** | 50% | 100% | 100% |
| `src/router/ProtectedRoute.jsx` | **100%** | 90% | 100% | 100% |
| `src/layouts/MainLayout.jsx` | 66,66% | 25% | 100% | 66,66% |
| **Subtotal router** | **100%** | **83,33%** | **100%** | **100%** |
| **Subtotal layouts** | **66,66%** | **25,00%** | **100%** | **66,66%** |

### 4.6 `src/api` — capa de integración REST — **74,67%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/api/http.js` | 94,11% | 88,88% | 100% | 96,66% |
| `src/api/catalogApi.js` | 90% | 100% | 80% | 90% |
| `src/api/ordersApi.js` | 50% | 75% | 37,50% | 50% |
| `src/api/cartApi.js` | 50% | 0% | 40% | 50% |
| `src/api/authApi.js` | 46,66% | 50% | 71,42% | 50% |
| **Subtotal** | **74,67%** | **73,33%** | **64,52%** | **76,47%** |

### 4.7 Raíz de `src` — **81,82%**
| Archivo | Stmts | Branch | Funcs | Lines |
| --- | --- | --- | --- | --- |
| `src/App.jsx` | **100%** | 100% | 100% | 100% |
| `src/config.js` | 80% | 71,42% | 50% | 88,88% |
| **Subtotal** | **81,82%** | **71,43%** | **66,67%** | **90,00%** |

### 4.8 Total
```
All files         |  87,44 |  75,91 |  88,99 |  90,26
```

> **Nota sobre el reporte:** el archivo `src/components/orderCard.jsx` aparece contado dos veces en `coverage-summary.json` (como `OrderCard.jsx` y `orderCard.jsx`) porque `Account.jsx` y `Admin.jsx` lo importan con mayúscula y el test con minúscula; en Windows ambas rutas resuelven al mismo archivo. Corregido el alias, la cifra real de sentencias es **87,43% (647/740)**, prácticamente idéntica a la reportada.

---

## 5. Detalle de la suite (132 pruebas en 21 archivos)

| Archivo | N.º | Qué verifica |
| --- | --- | --- |
| `src/App.test.jsx` | 1 | Montaje completo con todos los providers (NavBar + Home + Footer) |
| **Componentes** | **52** | |
| `src/components/ProductModal.test.jsx` | 15 | Backdrop, Escape (spy + cleanup), géneros, variantes, cantidad, precio con descuento, stock, "Agotado" y añadir al carrito |
| `src/components/OrderCard.test.jsx` | 10 | Render condicional (`showUser`), número/fecha, envío, teléfono, ítems, total, descuento y estado |
| `src/components/CartDrawer.test.jsx` | 9 | Vacío, hidratación de `sessionStorage`, cantidades, descuento de pareja, cierre por botón/overlay y enlace a `/carrito` |
| `src/components/NavBar.test.jsx` | 8 | Logo, enlaces, badge; **interacción**: búsqueda → `/shop?q=` y apertura del `CartDrawer` |
| `src/components/ProductCard.test.jsx` | 5 | Nombre, precio "Desde", disponibilidad, "Agotado" y producto sin variantes |
| `src/components/categorySidebar.test.jsx` | 3 | Render de categorías con hash, categoría activa inicial y scroll-spy |
| `src/components/Footer.test.jsx` | 2 | Copyright y enlaces `mailto:` |
| **Contextos** | **27** | |
| `src/contexts/AuthContext.test.jsx` | 14 | Registro/login/logout con `fetch` mockeado, validaciones, 409/400, expiración de token, 401 en microservicios, `getUsers` y purga de clave heredada |
| `src/contexts/CartContext.test.jsx` | 7 | `addToCart`, combinar ítems, `changeQty`, `removeItem`, `clearCart`, totales, hidratación y regla de pareja |
| `src/contexts/OrdersContext.test.jsx` | 6 | `GET /orders`, `addOrder` (éxito/409/sin sesión) y `getAllOrders` (`GET /admin/orders`) |
| **Páginas** | **30** | |
| `src/pages/Login.test.jsx` | 8 | Login/registro, campos obligatorios, credenciales incorrectas, error de contraseña y redirección por rol (`/cuenta` vs `/admin`) |
| `src/pages/Cart.test.jsx` | 7 | Estado vacío, totales/descuento, cantidades, validación de envío, sin sesión, `POST /orders` y conflicto 409 de stock |
| `src/pages/Shop.test.jsx` | 6 | Catálogo + sidebar, búsqueda `q`, estado vacío, apertura/cierre del modal (Escape) y error de catálogo |
| `src/pages/Home.test.jsx` | 3 | Hero/CTA, secciones y tarjetas (categorías, ventajas, stats, testimonios) |
| `src/pages/Account.test.jsx` | 3 | Datos de cuenta, historial por email y logout |
| `src/pages/Admin.test.jsx` | 3 | Historial general, `showUser` y logout |
| **Router** | **9** | |
| `src/router/AppRouter.test.jsx` | 5 | Render por ruta, `document.title` y rutas protegidas (`/cuenta`, `/admin`) |
| `src/router/ProtectedRoute.test.jsx` | 4 | Redirección sin sesión, rol incorrecto y render con rol correcto / sin rol |
| **Utilidades** | **13** | |
| `src/utils/pricing.test.jsx` | 7 | `formatPrice` (formato CL), `getProductKey` y `computePricing` (descuento por pareja, carrito vacío) |
| `src/utils/stock.test.jsx` | 6 | `countVariantInCart`, `stockRemaining` e `isProductSoldOut` |

---

## 6. Uso de mocks y spies

| Test | Dependencia aislada | Técnica |
| --- | --- | --- |
| `AuthContext`, `OrdersContext` | `fetch` | `createFetchMock()` (mock por método+URL, registro de `calls`) |
| `ProductModal`, `Cart` | callbacks / `alert` | `createSpy()` (conteo de llamadas) |
| `AuthContext` | `window.localStorage` | `createStorageMock()` + `Object.defineProperty` |
| `CartContext`, `CartDrawer` | `sessionStorage` | Verificación de lectura/escritura real |
| Páginas | Navegación y contexto | `renderWithProviders` + `MemoryRouter` |

---

## 7. Análisis

### Fortalezas
- **Router al 100%** y páginas/componentes por encima del 94%: la capa visible de la aplicación está bien protegida.
- **Flujos completos cubiertos**: compra end-to-end (validación de datos, `POST /orders`, conflicto 409 por stock, descuento de pareja, vaciado del carrito).
- **Pruebas de comportamiento**, no solo de render (Escape, backdrop, scroll-spy, redirecciones por rol, búsqueda con query string).
- **Uso real de mocks/spies** para aislar `fetch`, Web Storage, callbacks y `alert`.
- **Suite rápida y determinista**: ~0,8 s en Karma; 132/132 exitosas de forma repetida.
- **Cobertura de la capa de API**: `src/api/*` y `src/config.js` quedan incluidos en el reporte (74,67% en la capa `api`).

### Áreas de mejora
| Gap | Impacto | Acción propuesta |
| --- | --- | --- |
| `src/api/authApi.js` (46,66%), `cartApi.js` (50%), `ordersApi.js` (50%) | Medio | Cubrir los endpoints no ejercitados (logout, `PUT/DELETE /cart/items`, tracking) |
| `CartContext.jsx` (71,07%, branch 50%) | Medio | Edge cases de `catch` sobre storage y ramas de error |
| `MainLayout.jsx` (66,66%, branch 25%) | Bajo | Test de scroll a ancla `#nosotros` |
| `AppRouter.jsx` (branch 50%) | Bajo | Ruta desconocida (fallback de título) |
| `jwt.js` (71,42%) | Bajo | Rama de token malformado en `isTokenExpired` |
| **Total branches (75,91%)** | Medio | Es la métrica más baja; priorizar ramas de manejo de errores |

### Conclusión
La suite **cumple y supera ampliamente** el requisito de *"al menos 10 pruebas unitarias"*: se ejecutan **132 pruebas en 21 archivos, todas exitosas**, sobre un navegador real (Chrome Headless) con **Jasmine + Karma**.

La cobertura global de **87,44% en sentencias y 90,26% en líneas** supera el objetivo del 80% en las métricas principales. Las ramas (75,91%) son el punto más débil y quedan identificadas las acciones para elevarlas. El proyecto queda en condiciones sólidas para la evaluación, con una base efectiva para prevenir regresiones.

---

_Informe generado a partir de `coverage/coverage-summary.json` (ejecución del 09-12-2026)._
