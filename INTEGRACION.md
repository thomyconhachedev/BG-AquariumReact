# Documento APIs e Integración — BG Aquarium

## Proyecto: BG Aquarium — Frontend React + 3 microservicios Spring Boot

| Campo | Valor |
| --- | --- |
| **Versión del documento** | 1.0 |
| **Fecha** | Diciembre 2026 |
| **Asignatura** | Desarrollo Fullstack II (DSY1104) — Evaluación Final Transversal |
| **Documentos relacionados** | `DOCUMENTACION-APIS.md` (referencia de endpoints), `ARQUITECTURA-MICROSERVICIOS.md` (propuesta de arquitectura) |

---

## 1. Arquitectura general

El sistema está compuesto por **una SPA en React** que consume **tres microservicios Spring Boot** independientes, cada uno con su propia base de datos MySQL. No existe un gateway: el frontend se conecta directamente a cada servicio mediante su URL base.

**Figura 1**
Arquitectura de integración entre frontend, microservicios y bases de datos

![Diagrama de arquitectura con el frontend React conectando a auth-service, catalog-service y order-service, cada uno con su base de datos MySQL, y las comunicaciones internas entre servicios](docs/img/integracion/int1-arquitectura.png)

Nota: order-service se comunica con catalog-service mediante OpenFeign usando la cabecera X-Internal-Token, y con auth-service mediante X-Internal-Key. Ambas claves están compartidas entre los tres application.properties.

### 1.1 Puntos de integración

| # | Integración | Mecanismo | Protocolo |
| --- | --- | --- | --- |
| 1 | Frontend → auth-service | `fetch` + `Authorization: Bearer` | REST/JSON sobre HTTP |
| 2 | Frontend → catalog-service | `fetch` + `Authorization: Bearer` | REST/JSON sobre HTTP |
| 3 | Frontend → order-service | `fetch` + `Authorization: Bearer` | REST/JSON sobre HTTP |
| 4 | order-service → catalog-service | **OpenFeign** + `X-Internal-Token` | REST/JSON interno |
| 5 | order-service → auth-service | `RestTemplate` + `X-Internal-Key` | REST/JSON interno |
| 6 | Frontend → navegador | `localStorage` (sesión) / `sessionStorage` (carrito invitado) | Web Storage |

### 1.2 Configuración de URLs en el frontend

`src/config.js` define las tres URLs base con soporte de variables de entorno de Vite:

```js
export const AUTH_URL    = fromEnv('VITE_AUTH_URL', 'VITE_API_URL') || 'http://<host-auth>:8080/api/v1'
export const CATALOG_URL = fromEnv('VITE_CATALOG_URL')              || 'http://<host-catalog>:8080/api/v1'
export const ORDER_URL   = fromEnv('VITE_ORDER_URL')                || 'http://<host-order>:8080/api/v1'
```

Si no existen `.env`, se usan las URLs por defecto de EC2, de modo que el build funciona *out of the box*.

### 1.3 Cliente HTTP compartido

`src/api/http.js` es el único punto por el que sale el tráfico HTTP:

- Envía `Content-Type: application/json`.
- Adjunta `Authorization: Bearer <token>` desde `localStorage['sesionActiva']`.
- Normaliza cualquier error en una instancia `ApiError` con `{ status, error, message, details }`.
- Escucha el evento global `bg:unauthorized` ante un **401** y cierra la sesión automáticamente.

---

## 2. Modelo de base de datos

Se aplica el patrón **database-per-service**: cada microservicio es dueño de su esquema y **no existen claves foráneas entre bases de datos**. Las referencias cruzadas (`user_id`, `variant_id`) son **lógicas** y se resuelven consultando al microservicio propietario.

**Figura 2**
Modelo entidad-relación de las tres bases de datos

![Diagrama entidad-relación con las tablas users, tokenauth, category, product, variant, stock_reserve_keys, carts, cart_items, orders, order_items y order_status_history](docs/img/integracion/int2-modelo-datos.png)

Nota: Los esquemas se crean y actualizan con Hibernate (ddl-auto=update) y el catálogo inicial se siembra desde data.sql en catalog-service.

### 2.1 Tablas por base de datos

| Base de datos | Microservicio | Tablas | Relaciones |
| --- | --- | --- | --- |
| **`db_auth`** | auth-service | `users`, `tokenauth` | `tokenauth.id_usuario → users.id` (revocación de tokens) |
| **`db_catalog`** | catalog-service | `category`, `product`, `variant`, `stock_reserve_keys` | `category 1—N product 1—N variant`; `stock_reserve_keys.variant_id → variant.id` |
| **`db_orders`** | order-service | `carts`, `cart_items`, `orders`, `order_items`, `order_status_history`, `order_sequences` | `carts 1—N cart_items`; `orders 1—N order_items`; `orders 1—N order_status_history` |

### 2.2 Detalle de entidades

**`db_auth`**

| Tabla | Columnas | Restricciones |
| --- | --- | --- |
| `users` | `id`, `nombre`, `email`, `password_hash`, `rol`, `created_at`, `updated_at` | `email` único; `rol` ∈ {`ADMIN`, `USUARIO`} |
| `tokenauth` | `id`, `token`, `tipo_token`, `fecha_exp`, `id_usuario` | `token` activo requerido por el filtro JWT |

**`db_catalog`**

| Tabla | Columnas | Restricciones |
| --- | --- | --- |
| `category` | `id` (slug), `title` | PK |
| `product` | `id`, `name`, `slug`, `description`, `category_id` + atributos de especie | `category_id` FK → `category` |
| `variant` | `id`, `product_id`, `label`, `price`, `stock`, `img` | `product_id` FK → `product` |
| `stock_reserve_keys` | `id`, `reserve_key`, `variant_id`, `quantity` | `reserve_key` único → idempotencia |

**`db_orders`**

| Tabla | Columnas | Restricciones |
| --- | --- | --- |
| `carts` | `id`, `user_id` | `user_id` único (un carrito por usuario) |
| `cart_items` | `id`, `cart_id`, `variant_id`, `name`, `price`, `qty`, `img` | `(cart_id, name)` único — fusiona ítems iguales |
| `orders` | `id`, `number`, `tracking`, `user_id`, `email_usuario`, `status`, `subtotal`, `discount`, `total`, `items_count`, … | `number` y `tracking` únicos |
| `order_items` | `id`, `order_id`, `name`, `variant_id`, `variant_label`, `price`, `qty`, `subtotal` | `order_id` FK → `orders` |
| `order_status_history` | `id`, `order_id`, `status`, `changed_at`, `changed_by` | `order_id` FK → `orders` |
| `order_sequences` | `id`, `seq` | Correlativo `ORD-{año}-{seq}` |

### 2.3 Referencias lógicas entre bases de datos

| Referencia | Ubicación | Se resuelve contra | Endpoint usado |
| --- | --- | --- | --- |
| `user_id` | `db_orders.carts`, `db_orders.orders` | `db_auth.users` | `GET /api/v1/users/{id}` o `GET /api/v1/users/batch` |
| `variant_id` | `db_orders.cart_items`, `db_orders.order_items` | `db_catalog.variant` | `GET /api/v1/products/{id}` |
| `email_usuario` | `db_orders.orders` | `db_auth.users.email` | Denormalizado al momento de crear el pedido |

---

## 3. Endpoints utilizados por el frontend

### 3.1 Mapeo archivo → endpoint

| Módulo frontend | Método | Endpoint real | Auth |
| --- | --- | --- | --- |
| `src/api/authApi.js` | `POST` | `/api/v1/auth/register` | Pública |
| | `POST` | `/api/v1/auth/login` | Pública |
| | `POST` | `/api/v1/auth/logout` | Bearer |
| | `GET` | `/api/v1/users/me` | Bearer |
| | `GET` | `/api/v1/users/list` | Bearer `ADMIN` |
| | `PUT` | `/api/v1/users/{id}/role` | Bearer `ADMIN` |
| `src/api/catalogApi.js` | `GET` | `/api/v1/categories/list` | Pública |
| | `GET` | `/api/v1/products/list?category=&q=` | Pública |
| | `GET` | `/api/v1/products/{id}` | Pública |
| `src/api/cartApi.js` | `GET` | `/api/v1/cart/current` | Bearer |
| | `POST` | `/api/v1/cart/items` | Bearer |
| | `PUT` | `/api/v1/cart/items/{id}` | Bearer |
| | `DELETE` | `/api/v1/cart/items/{id}` | Bearer |
| | `DELETE` | `/api/v1/cart/clear` | Bearer |
| `src/api/ordersApi.js` | `POST` | `/api/v1/orders/quote` | Bearer |
| | `POST` | `/api/v1/orders/checkout` | Bearer |
| | `GET` | `/api/v1/orders/mine` | Bearer |
| | `GET` | `/api/v1/orders/{id}` | Bearer |
| | `GET` | `/api/v1/orders/{id}/tracking` | Bearer |
| | `GET` | `/api/v1/admin/orders/list` | Bearer `ADMIN` |
| | `PATCH` | `/api/v1/admin/orders/{id}/status` | Bearer `ADMIN` |

**Total: 22 endpoints consumidos** de los 36 documentados en `DOCUMENTACION-APIS.md`.

### 3.2 Endpoints disponibles pero no consumidos aún

| Servicio | Endpoints sin usar en la UI |
| --- | --- |
| catalog-service | `POST /products/create`, `PUT /products/{id}`, `DELETE /products/{id}`, `PATCH /variants/{variantId}/stock` |
| auth-service | `PATCH /users/update/{id}`, `PATCH /users/changeRole/{id}`, `DELETE /users/eliminar/{id}`, `GET /users/{id}`, `GET /users/batch`, `GET /users/findById/{id}`, `GET /users/findByEmail/{email}`, `POST /auth/service-token` |
| order-service | `GET /admin/orders/list` lo consume la UI; el resto está cubierto |

> Los endpoints de **CRUD de producto** ya están implementados y documentados en el backend; la interfaz administrativa que los utilice está pendiente de desarrollo.

---

## 4. Flujos de integración

### 4.1 Autenticación y persistencia de sesión

```
1. Usuario completa el formulario de login
2. Frontend → POST /api/v1/auth/login { email, password }
3. auth-service valida contra users.password_hash (BCrypt)
4. auth-service → 200 { token, tokenType, expiresIn, user }
5. Frontend guarda { token, user } en localStorage['sesionActiva']
6. Toda petición posterior envía Authorization: Bearer <token>
7. El filtro JWT del servicio destino valida firma, expiración
   y que el token siga activo en la tabla tokenauth
8. Ante un 401, http.js dispara el evento 'bg:unauthorized'
   → AuthContext limpia localStorage y redirige a /login
```

**Resultado:** la sesión **sobrevive a recargas de página** porque se relee desde `localStorage` y el token se decodifica con `src/utils/jwt.js` (`isTokenExpired`).

### 4.2 Carrito: invitado → usuario

```
1. Invitado añade productos → CartContext persiste en sessionStorage['bg_cart']
2. Al iniciar sesión, el carrito de invitado se migra al order-service
   (POST /api/v1/cart/items por cada ítem)
3. A partir de ahí el carrito vive en db_orders (tabla carts/cart_items)
4. GET /api/v1/cart/current devuelve el estado autoritativo
```

### 4.3 Checkout en dos fases (quote + checkout)

**Figura 3**
Diagrama de secuencia del flujo de compra

![Diagrama de secuencia del flujo de compra entre el cliente, el frontend, order-service, catalog-service y auth-service, con los casos de éxito y de stock insuficiente](docs/img/integracion/int3-flujo-compra.png)

Nota: El checkout ejecuta una reserva atómica de stock en catalog-service antes de crear el pedido; si la reserva falla se responde 409 y no se genera ninguna orden.

| Fase | Endpoint | Efecto |
| --- | --- | --- |
| 1. Cotización | `POST /api/v1/orders/quote` | Calcula `subtotal`, `discount` y `total` con el `PricingService`. **No** toca stock ni crea la orden. |
| 2. Confirmación | `POST /api/v1/orders/checkout` | Reserva stock en catalog-service (OpenFeign), crea `Order` + `OrderItem` + `OrderStatusHistory`, vacía el carrito y devuelve `number` y `tracking`. |

**Manejo de fallos:**

| Condición | Código | Efecto |
| --- | --- | --- |
| Stock insuficiente | `409` | La transacción local revierte: **no se crea la orden** y el carrito queda intacto. El frontend muestra el modal "No se pudo procesar el pedido" con el detalle por variante. |
| catalog-service caído | `503` | `CatalogUnavailableException` — se informa al usuario sin perder el carrito. |
| Sesión ausente/expirada | `401` | `http.js` cierra la sesión y redirige al login. |
| Carrito vacío | `400` | `"Tu carrito está vacío"` |

### 4.4 Comunicación interna entre servicios

| Origen | Destino | Mecanismo | Cabecera | Uso |
| --- | --- | --- | --- | --- |
| order-service | catalog-service | **OpenFeign** (`CatalogClient`) | `X-Internal-Token` | `POST /stock/reserve`, `POST /stock/release` |
| order-service | auth-service | HTTP interno | `X-Internal-Key` | `GET /users/internal/email/{email}` |

Ambas claves (`internal.api.key`) están configuradas con el mismo valor en los tres `application.properties`. Los tres servicios propagan además `X-Request-Id` para correlacionar la traza de una petición de extremo a extremo.

---

## 5. Pruebas

### 5.1 Backend — 146 pruebas, 0 fallos

| Microservicio | Suite | Pruebas | Qué verifica |
| --- | --- | --- | --- |
| **auth-service** | `AuthApplicationTests` | 1 | Arranque del contexto |
| | `AuthControllerTest` | 5 | `POST /auth/login`, `/register`, `/logout` vía MockMvc |
| | `UserControllerTest` | 8 | Endpoints de usuario + **403 por rol** |
| | `JwtAuthenticationFilterTest` | 5 | Filtro JWT: token válido, expirado, revocado |
| | `JwtCompatTest` | 1 | Compatibilidad de derivación de clave UTF-8 |
| | `AuthServiceTest` | 8 | Emisión de tokens y reglas de negocio |
| | `UserServiceTest` | 8 | CRUD de usuarios y protección del último admin |
| | **Subtotal** | **36** | |
| **catalog-service** | `CatalogServiceApplicationTests` | 1 | Arranque del contexto |
| | `CatalogServiceIntegrationTest` | **25** | **HTTP real** sobre puerto aleatorio con Testcontainers MySQL: endpoints y seguridad **401/403** |
| | `CatalogServiceTest` | 6 | Lógica de catálogo |
| | `StockServiceTest` | 12 | Reserva atómica e idempotente de stock |
| | `SlugUtilsTest` | 3 | Generación de slugs |
| | **Subtotal** | **47** | |
| **order-service** | `AdminOrderControllerTest` | 7 | Listado y cambio de estado (máquina de estados) |
| | `CartControllerTest` | 6 | CRUD del carrito |
| | `OrderControllerTest` | 7 | Quote, checkout, historial y tracking |
| | `JwtAuthenticationFilterTest` | 5 | Filtro JWT del servicio |
| | `JwtServiceTest` | 6 | Parseo y validación de tokens |
| | `CartServiceTest` | 8 | Reglas de carrito |
| | `OrderServiceTest` | 16 | Creación de pedidos y transiciones |
| | `PricingServiceTest` | 8 | Descuento por pareja y cálculo de totales |
| | **Subtotal** | **63** | |
| | | **146** | **0 fallos, 0 errores** |

> Fuente: reportes `target/surefire-reports/*.txt` de cada microservicio.

### 5.2 Frontend — 132 pruebas unitarias + 20 E2E

| Nivel | Herramienta | Cantidad | Qué verifica |
| --- | --- | --- | --- |
| Unitarias | **Jasmine + Karma** (Chrome Headless) | **132** en 21 archivos | Renderizado, estado, eventos, contextos, capa `api/` y utilidades. Cobertura **87,44%** (ver `INFORME-COBERTURA.md`). |
| E2E | **Playwright** | **20** en 5 specs | Registro, login, roles, protección de rutas, catálogo, búsqueda, carrito y compra completa contra el backend real. |

Las pruebas unitarias de la capa `src/api/` usan `createFetchMock()` (`test-support/mocks.js`) para verificar el **contrato** de cada llamada: método, URL resuelta, cabecera `Authorization` y forma de la respuesta.

### 5.3 Cobertura de la integración en el frontend

| Archivo | Stmts | Qué cubre |
| --- | --- | --- |
| `src/api/http.js` | 94,11% | Cliente HTTP, `ApiError`, manejo de 401 global |
| `src/api/catalogApi.js` | 90,00% | Endpoints de catálogo |
| `src/config.js` | 80,00% | Resolución de URLs de los 3 servicios |
| `src/api/authApi.js` | 46,66% | Endpoints de autenticación |
| `src/api/cartApi.js` | 50,00% | Endpoints de carrito |
| `src/api/ordersApi.js` | 50,00% | Endpoints de pedidos |

---

## 6. Resultado de la comunicación

### 6.1 Estado de las instancias de prueba

| Instancia | Propósito | Estado al 09-12-2026 |
| --- | --- | --- |
| `184.192.22.44:8080` | auth-service | ⚠️ **No responde** (timeout en TCP 8080 y ping) |
| `18.204.255.205:8080` | catalog-service | ⚠️ **No responde** (timeout en TCP 8080 y ping) |
| `44.214.206.100:8080` | order-service | ⚠️ **No responde** (timeout en TCP 8080 y ping) |

> **Solución aplicada:** al no ser accesibles las instancias EC2, se levantó el stack **completo en local** para ejecutar la prueba de comunicación real: tres contenedores MySQL 8 (Docker, puertos 3307/3308/3309) y los tres microservicios Spring Boot (puertos 8081/8082/8083), con el frontend apuntando a ellos mediante `VITE_AUTH_URL`, `VITE_CATALOG_URL` y `VITE_ORDER_URL`. Los resultados de §6.4 provienen de esa ejecución.

### 6.2 Estados HTTP verificados por pruebas automatizadas

Las siguientes respuestas fueron verificadas por las suites de cada microservicio. Las columnas "Origen de la evidencia" indican la suite que ejecuta la petición real sobre el endpoint.

| Endpoint | Método | Estado verificado | Condición | Evidencia |
| --- | --- | --- | --- | --- |
| `/api/v1/auth/register` | `POST` | `201` | Registro correcto (primer usuario = `ADMIN`) | `AuthControllerTest` |
| `/api/v1/auth/register` | `POST` | `409` | Email duplicado | `AuthServiceTest` |
| `/api/v1/auth/register` | `POST` | `400` | Validación `@Valid` (password < 8) | `AuthControllerTest` |
| `/api/v1/auth/login` | `POST` | `200` | Credenciales válidas → JWT | `AuthControllerTest` |
| `/api/v1/auth/login` | `POST` | `401` | Credenciales inválidas | `AuthServiceTest` |
| `/api/v1/auth/logout` | `POST` | `200` | Token revocado en `tokenauth` | `AuthControllerTest` |
| `/api/v1/users/list` | `GET` | `200` | Rol `ADMIN` autorizado | `UserControllerTest` |
| `/api/v1/users/list` | `GET` | `403` | Rol insuficiente | `UserControllerTest` |
| `/api/v1/users/{id}` | `GET` | `404` | Usuario inexistente | `UserServiceTest` |
| `/api/v1/users/changeRole/{id}` | `PATCH` | `409` | Único administrador no degradable | `UserServiceTest` |
| `/api/v1/products/list` | `GET` | `200` | Catálogo público | `CatalogServiceIntegrationTest` |
| `/api/v1/products/{id}` | `GET` | `404` | Producto inexistente | `CatalogServiceIntegrationTest` |
| `/api/v1/products/create` | `POST` | `201` | Creación con rol `ADMIN` | `CatalogServiceIntegrationTest` |
| `/api/v1/products/create` | `POST` | `403` | Sin rol `ADMIN` | `CatalogServiceIntegrationTest` |
| `/api/v1/products/create` | `POST` | `400` | Validación de campos | `CatalogServiceTest` |
| `/api/v1/products/{id}` | `DELETE` | `204` | Eliminación correcta | `CatalogServiceIntegrationTest` |
| `/api/v1/variants/{id}/stock` | `PATCH` | `200` | Ajuste de stock | `StockServiceTest` |
| `/api/v1/stock/reserve` | `POST` | `200` | Stock suficiente → `reserved: true` | `StockServiceTest` |
| `/api/v1/stock/reserve` | `POST` | `409` | Stock insuficiente → `conflicts[]`, sin descuento | `StockServiceTest` |
| `/api/v1/stock/reserve` | `POST` | `200` | Clave repetida → idempotente | `StockServiceTest` |
| `/api/v1/stock/reserve` | `POST` | `401` | Token interno ausente/inválido | `CatalogServiceIntegrationTest` |
| `/api/v1/cart/current` | `GET` | `200` | Carrito del usuario (o vacío) | `CartControllerTest` |
| `/api/v1/cart/items` | `POST` | `201` | Ítem agregado + cabecera `Location` | `CartControllerTest` |
| `/api/v1/cart/items/{id}` | `PUT` | `200` | Cantidad actualizada | `CartControllerTest` |
| `/api/v1/cart/items/{id}` | `DELETE` | `200` | Ítem eliminado | `CartControllerTest` |
| `/api/v1/orders/quote` | `POST` | `200` | Totales + `appliedRules` | `OrderControllerTest` |
| `/api/v1/orders/quote` | `POST` | `400` | Sin ítems | `OrderControllerTest` |
| `/api/v1/orders/checkout` | `POST` | `201` | Pedido creado, carrito vaciado | `OrderControllerTest` |
| `/api/v1/orders/checkout` | `POST` | `400` | Carrito vacío | `OrderServiceTest` |
| `/api/v1/orders/mine` | `GET` | `200` | Historial del usuario | `OrderControllerTest` |
| `/api/v1/orders/{id}` | `GET` | `404` | No existe o no pertenece al usuario | `OrderControllerTest` |
| `/api/v1/orders/{id}/tracking` | `GET` | `200` | Tracking con `history[]` | `OrderControllerTest` |
| `/api/v1/admin/orders/list` | `GET` | `200` | Listado global (rol `ADMIN`) | `AdminOrderControllerTest` |
| `/api/v1/admin/orders/{id}/status` | `PATCH` | `200` | Transición válida | `AdminOrderControllerTest` |
| `/api/v1/admin/orders/{id}/status` | `PATCH` | `409` | Transición inválida | `AdminOrderControllerTest` |
| `/api/v1/admin/orders/{id}/status` | `PATCH` | `404` | Pedido inexistente | `AdminOrderControllerTest` |
| Cualquier endpoint | `—` | `401` | Token ausente o inválido | `JwtAuthenticationFilterTest` (×2 servicios) |
| Cualquier endpoint | `—` | `403` | Rol insuficiente | `UserControllerTest`, `CatalogServiceIntegrationTest` |

**Resumen: 38 combinaciones endpoint/estado verificadas, con 146 pruebas backend en total y 0 fallos.**

### 6.3 Verificación del contrato en el frontend

Las pruebas unitarias del frontend confirman que la capa `src/api/` emite las peticiones con la forma esperada:

| Verificación | Prueba |
| --- | --- |
| `fetch` recibe la URL resuelta y el método correcto | `AuthContext.test.jsx`, `OrdersContext.test.jsx` |
| Se adjunta `Authorization: Bearer <token>` | `AuthContext.test.jsx` |
| Los errores se normalizan a `ApiError { status, message }` | `AuthContext.test.jsx` |
| Un `401` dispara el cierre global de sesión | `AuthContext.test.jsx` |
| Un `409` de stock se propaga al modal de error de compra | `Cart.test.jsx` |
| La sesión se persiste y se relee de `localStorage` | `AuthContext.test.jsx`, `App.test.jsx` |

### 6.4 Registro de comunicación en vivo

**Fecha de la ejecución:** 09-12-2026 · **Entorno:** stack completo en local (MySQL 8 en Docker + 3 microservicios Spring Boot + frontend Vite) · **Método:** las peticiones fueron disparadas por la interfaz real en un navegador (Playwright) contra los servicios, registrando método, ruta, cabecera y código de respuesta.

| # | Método | Ruta | Cabecera | Estado | Resultado observado |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/v1/auth/register` | `Content-Type: application/json` | **201** | Usuario creado con rol `ADMIN` (primer registro) |
| 2 | `POST` | `/api/v1/auth/register` | `Content-Type: application/json` | **201** | Usuario creado con rol `USUARIO` (segundo registro) |
| 3 | `POST` | `/api/v1/auth/login` | `Content-Type: application/json` | **200** | Devuelve `{ token, tokenType: "Bearer", expiresIn: 86400, user }`; el frontend persiste `{ token, user }` en `localStorage['sesionActiva']` |
| 4 | `GET` | `/api/v1/users/list` | *sin cabecera* | **403** | Acceso denegado sin token: la autorización por roles funciona |
| 5 | `GET` | `/api/v1/categories/list` | *público* | **200** | Devuelve las 5 categorías del catálogo |
| 6 | `GET` | `/api/v1/products/list` | *público* | **200** | Devuelve el catálogo completo (≈14,5 KB con variantes y stock) |
| 7 | `POST` | `/api/v1/cart/items` | `Authorization: Bearer <jwt>` | **201** | Ítem agregado al carrito; respuesta con `Location: /api/v1/cart/current` |
| 8 | `GET` | `/api/v1/cart/current` | `Authorization: Bearer <jwt>` | **200** | Devuelve `{ itemsCount: 1, subtotal: 10000, discount: 0, total: 10000 }` |
| 9 | `POST` | `/api/v1/orders/checkout` | `Authorization: Bearer <jwt>` | **201** | Pedido creado: `ORD-2026-00002`, seguimiento `BGA-MKEJHA`, estado `pendiente`; carrito vaciado |
| 10 | `DELETE` | `/api/v1/cart/clear` | `Authorization: Bearer <jwt>` | **200** | Carrito vacío devuelto tras la compra |
| 11 | `GET` | `/api/v1/orders/mine` | `Authorization: Bearer <jwt>` | **200** | Historial del usuario con el pedido recién creado |
| 12 | `GET` | `/api/v1/admin/orders/list` | `Authorization: Bearer <jwt>` (rol `ADMIN`) | **200** | Listado global de pedidos disponible solo para administrador |

**Resultado general:** las 12 peticiones respondieron con el código esperado y la interfaz reflejó correctamente cada cambio (carrito con producto, modal de compra exitosa con número de pedido y seguimiento, historial de compras actualizado). La comunicación frontend ↔ backend se verificó de extremo a extremo.

**Ejemplo de la respuesta del checkout (punto 9):**
```json
{
  "id": 2, "number": "ORD-2026-00002", "tracking": "BGA-MKEJHA",
  "status": "pendiente", "subtotal": 10000, "discount": 0, "total": 10000,
  "itemsCount": 1, "emailUsuario": "admin@bgaquarium.cl",
  "nombreCliente": "Equipo BG Aquarium",
  "direccion": "Av. Libertador 1234, Santiago",
  "date": "09-12-2026 21:15"
}
```

> **Reproducir esta prueba:** levantar las tres bases con `docker compose up -d` (en `BG-Aquarium-CatalogService`), arrancar cada microservicio con `SERVER_PORT` y `SPRING_DATASOURCE_URL` locales, iniciar el frontend con `VITE_AUTH_URL`/`VITE_CATALOG_URL`/`VITE_ORDER_URL` apuntando a esos puertos y ejecutar `node docs/manual/capturar.mjs`, que recorre el flujo completo de compra y deja las capturas en `docs/img/manual/`.

---

## 7. Limitaciones conocidas

| Limitación | Impacto | Estado |
| --- | --- | --- |
| No existe un **API Gateway** (Fase 4) | El frontend conoce las 3 URLs directamente | Pendiente (backlog) |
| No hay endpoint de **refresh token** | El token dura 24 h y al expirar se debe volver a iniciar sesión | Pendiente |
| **Sin Flyway**: el esquema se crea con `ddl-auto=update` | No hay control de versiones del esquema de BD | Pendiente |
| Rol **`VENDEDOR` no implementado** | Solo existen `ADMIN` y `USUARIO` (+ token `SERVICIO`) | Pendiente |
| CRUD de producto **sin interfaz en el frontend** | Los endpoints existen pero la UI no los usa | Pendiente |
| Instancias EC2 **inaccesibles** al 09-12-2026 | La prueba de comunicación se ejecutó contra el stack levantado en local (ver §6.1) | Resuelto en local |

---

_Documento APIs e Integración v1.0 — entregable oficial de la Evaluación Final Transversal (DSY1104)._
