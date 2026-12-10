# BG Aquarium — Propuesta de Arquitectura de Microservicios

> Documento de trabajo para el equipo. Objetivo: definir cómo descomponer la lógica
> actual de **BG-AquariumReact** (hoy 100% frontend) en microservicios backend con
> **Java + Spring Boot** y **MySQL**.
>
> Estado: **Fase 4 completada** — los 3 microservicios existen y el frontend ya
> consume sus APIs (capa `src/api/` + contexts sobre HTTP). Ver README.md.

---

## 1. Contexto

Originalmente la aplicación era una SPA **sin backend**: todo el estado vivía en el
 navegador. **Hoy (fase 4 completada)** la SPA consume los 3 microservicios:

| Área | Dónde vive hoy | Persistencia |
|---|---|---|
| Catálogo (20 productos + variantes) | `src/data/products.js` | Hardcodeado en el bundle |
| Usuarios, roles, sesión | `src/contexts/AuthContext.jsx` | `localStorage` |
| Carrito | `src/contexts/CartContext.jsx` | `sessionStorage` |
| Stock por variante | `src/utils/stock.js`, `StockContext` | `sessionStorage` (inicial aleatorio 10–20) |
| Pedidos y tracking | `src/contexts/OrdersContext.jsx` | `localStorage` |
| Pricing (descuento por pareja) | `src/utils/pricing.js` | — |

**Reglas de negocio a preservar:**

- El **primer** usuario registrado obtiene rol `admin`; el resto `usuario`.
- `/cuenta` requiere rol `usuario`; `/admin` requiere rol `admin`.
- Descuento **-10% por pareja** (macho + hembra del mismo producto).
- Stock por variante: se valida al agregar al carrito y se descuenta al confirmar la compra.
- Precios en **CLP**; cada pedido tiene `number` y `tracking`.
- Catálogo con 5 categorías: agua dulce, agua salada, plantas, accesorios, decoración.

**Problemas que resuelve la migración:** contraseñas en texto plano en `localStorage`,
stock aleatorio que se pierde al limpiar la sesión, pedidos no compartidos entre
dispositivos, catálogo imposible de actualizar sin redeploy del frontend.

---

## 2. Arquitectura propuesta

```
                        ┌──────────────────────┐
                        │   SPA React (actual)  │
                        │  (se mantiene, solo   │
                        │   cambia el origen    │
                        │   de los datos)       │
                        └──────────┬───────────┘
                                   │ HTTPS + JWT
                                   ▼
                        ┌──────────────────────┐
                        │   API Gateway         │  ← Fase 4 (opcional al inicio:
                        │   (Spring Cloud GW    │     el frontend puede pegar
                        │    o Nginx)           │     directo a cada servicio)
                        └──────────┬───────────┘
              ┌────────────────────┼────────────────────┐
              ▼                    ▼                    ▼
     ┌────────────────┐  ┌────────────────┐  ┌────────────────┐
     │ auth-service    │  │ catalog-service │  │ order-service   │
     │ :8081           │  │ :8082           │  │ :8083           │
     │                 │  │                 │  │                 │
     │ Usuarios        │  │ Productos       │  │ Pedidos         │
     │ Roles / JWT     │  │ Variantes       │  │ Checkout        │
     │ Sesiones        │  │ Categorías      │  │ Pricing         │
     │                 │  │ Stock           │  │ Tracking        │
     └───────┬────────┘  └───────┬────────┘  └───────┬────────┘
             ▼                   ▼                    ▼
        MySQL: db_auth      MySQL: db_catalog     MySQL: db_orders
```

**Principios:**

- **Database-per-service**: cada servicio es dueño absoluto de sus tablas. Ningún
  servicio consulta la BD de otro por SQL; la única forma de cruzar datos es por API.
- **Comunicación síncrona REST** entre servicios (OpenFeign/WebClient). No usamos
  broker de mensajes en esta fase (se contempla RabbitMQ más adelante para notificaciones).
- **JWT** emitido por `auth-service`; los demás servicios lo validan (público compartido o introspección).
- Cada servicio expone su propio **OpenAPI/Swagger** (springdoc-openapi).

---

## 3. Los 3 microservicios

Es la partición mínima recomendada. Cada uno tiene una responsabilidad clara y una
regla de negocio distinta. Más abajo quedan los servicios futuros (sección 6).

### 3.1 auth-service — Identidad y acceso

| | |
|---|---|
| **Puerto** | `8081` |
| **Responsabilidad** | Registro, login, emisión de JWT, roles y perfiles de usuario |
| **Reglas** | Validaciones de registro (email válido, password ≥ 8 chars, email único). El **primer** usuario registrado es `admin`; los siguientes `usuario`. Contraseñas con BCrypt. |
| **Reemplaza en el frontend** | `AuthContext.jsx`, `Login.jsx`, `ProtectedRoute.jsx` |

**Entidades**

```
User
├── id            BIGINT PK AUTO_INCREMENT
├── nombre        VARCHAR(120) NOT NULL
├── email         VARCHAR(160) NOT NULL UNIQUE
├── password_hash VARCHAR(100) NOT NULL   -- BCrypt, nunca texto plano
├── rol           ENUM('admin','usuario') NOT NULL DEFAULT 'usuario'
├── created_at    TIMESTAMP
└── updated_at    TIMESTAMP
```

**Endpoints**

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | pública | Registra usuario. Valida duplicado y password. Devuelve 201 |
| `POST` | `/api/v1/auth/login` | pública | Credenciales → JWT + refresh token + datos del usuario |
| `POST` | `/api/v1/auth/refresh` | pública | Refresh token → JWT + refresh token nuevos (rotación) |
| `POST` | `/api/v1/auth/logout` | pública | Revoca el refresh token (204) |
| `GET` | `/api/v1/users/me` | JWT | Perfil del usuario autenticado |
| `GET` | `/api/v1/users/list` | JWT `admin` | Lista de usuarios |
| `PUT` | `/api/v1/users/{id}/role` | JWT `admin` | Cambia rol de un usuario |
| `POST` | `/api/v1/internal/users/validate` | token interno | Verifica si un usuario existe (para order-service) |

**Ejemplo — `POST /api/v1/auth/login`**

```json
// request
{ "email": "admin@bgaquarium.cl", "password": "********" }

// 200 OK
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "refreshToken": "Kx9rT2pQ7wZ1mN4bY6cV0aB3dF5gH8jL2sQ9uW4xR7tE",
  "user": { "id": 1, "nombre": "Ana", "email": "admin@bgaquarium.cl", "rol": "admin" }
}
```

---

### 3.2 catalog-service — Catálogo, variantes y stock

| | |
|---|---|
| **Puerto** | `8082` |
| **Responsabilidad** | Productos, categorías, variantes (precio/imagen), atributos de especie y **stock por variante** |
| **Reglas** | Stock nunca negativo; la reserva de stock se hace de forma transaccional (endpoint interno para `order-service`). Un producto sin stock en todas sus variantes se considera agotado |
| **Reemplaza en el frontend** | `data/products.js`, `StockContext.jsx`, `utils/stock.js`, `Shop.jsx`, `ProductModal.jsx`, `ProductCard.jsx` |

> **Nota de diseño:** el stock vive aquí (y no en un servicio aparte) porque está
> atado a la variante. Si más adelante hay múltiples sucursales o reservas
> concurrentes complejas, extraer `inventory-service` (sección 6).

**Entidades**

```
Category
├── id     VARCHAR(60) PK        -- ej: 'categoria-dulce' (compatible con el frontend actual)
└── title  VARCHAR(120) NOT NULL

Product
├── id         VARCHAR(60) PK    -- ej: 'betta'
├── name       VARCHAR(160) NOT NULL
├── category_id VARCHAR(60) FK → Category
├── img        VARCHAR(255)      -- imagen principal
├── desc       TEXT
├── size, difficulty, temp, origin, ph, food, compat, avail  -- atributos de especie
└── created_at / updated_at

Variant
├── id         VARCHAR(60) PK    -- ej: 'betta-negro'
├── product_id VARCHAR(60) FK → Product
├── label      VARCHAR(80)       -- ej: 'Negro'
├── price      INT NOT NULL      -- CLP, entero (sin decimales)
├── img        VARCHAR(255)
└── stock      INT NOT NULL DEFAULT 0
```

**Endpoints**

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/categories/list` | pública | Lista de categorías |
| `GET` | `/api/v1/products/list?category=&q=` | pública | Listado con filtro por categoría y búsqueda |
| `GET` | `/api/v1/products/{id}` | pública | Detalle con variantes y stock |
| `POST` | `/api/v1/products/create` | JWT `admin` | Crea producto |
| `PUT` | `/api/v1/products/{id}` | JWT `admin` | Actualiza producto |
| `DELETE` | `/api/v1/products/{id}` | JWT `admin` | Elimina producto |
| `PATCH` | `/api/v1/variants/{variantId}/stock` | JWT `admin` | Ajuste manual de stock |
| `POST` | `/api/v1/stock/reserve` | inter-servicio | Reserva (descuenta) stock de varias variantes, de forma atómica. Si alguna no alcanza, **no descuenta nada** (409) |

**Ejemplo — `POST /api/v1/stock/reserve` (uso interno de order-service)**

```json
// request
{ "items": [ { "variantId": "betta-negro", "qty": 2 }, { "variantId": "globo-fahaka", "qty": 1 } ] }

// 200 OK
{ "reserved": true }

// 409 Conflict (stock insuficiente)
{ "reserved": false, "conflicts": [ { "variantId": "globo-fahaka", "requested": 1, "available": 0 } ] }
```

---

### 3.3 order-service — Carrito, checkout y pedidos

| | |
|---|---|
| **Puerto** | `8083` |
| **Responsabilidad** | Carrito persistente, cálculo de precios, creación de pedidos, tracking, historial |
| **Reglas** | Descuento **-10% por pareja** (macho + hembra del mismo producto: `pares = min(machos, hembras)`, descuento = `pares × precio × 2 × 0.10`). El checkout: valida/reserva stock vía `catalog-service`, calcula pricing y crea la orden con `number` + `tracking` |
| **Reemplaza en el frontend** | `CartContext.jsx`, `OrdersContext.jsx`, `utils/pricing.js`, `Cart.jsx`, `Account.jsx`, `Admin.jsx`, `OrderCard.jsx` |

**Entidades**

```
Cart
├── id        BIGINT PK
├── user_id   BIGINT (o email, para carritos de invitado)
└── items     → CartItem[]

CartItem
├── id         BIGINT PK
├── cart_id    FK
├── variant_id VARCHAR(60)   -- referencia lógica a catalog-service (no FK de BD)
├── product_name VARCHAR(160)
├── variant_label VARCHAR(80)
├── price      INT           -- precio unitario CLP al momento de agregar
└── qty        INT

Order
├── id          BIGINT PK
├── number      VARCHAR(20) UNIQUE   -- ej: 'ORD-2026-00042'
├── tracking    VARCHAR(30) UNIQUE   -- código de seguimiento
├── user_id     BIGINT / email_usuario VARCHAR(160)
├── status      ENUM('pendiente','pagado','enviado','entregado','cancelado')
├── subtotal    INT
├── discount    INT                  -- descuento por pareja
├── total       INT
├── created_at  TIMESTAMP
└── items       → OrderItem[]        -- snapshot: nombre, variante, precio, qty
```

**Endpoints**

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/cart/current` | JWT | Carrito del usuario |
| `POST` | `/api/v1/cart/items` | JWT | Agrega ítem (valida stock disponible vía catalog) |
| `DELETE` | `/api/v1/cart/items/{id}` | JWT | Quita ítem |
| `POST` | `/api/v1/orders/quote` | JWT | Calcula subtotal/descuento/total **sin** crear la orden |
| `POST` | `/api/v1/orders/checkout` | JWT | Checkout: reserva stock, crea pedido, devuelve `number` + `tracking` |
| `GET` | `/api/v1/orders/mine` | JWT | Historial del usuario autenticado |
| `GET` | `/api/v1/orders/{id}` | JWT | Detalle de pedido |
| `GET` | `/api/v1/orders/{id}/tracking` | JWT | Estado de seguimiento |
| `GET` | `/api/v1/admin/orders/list` | JWT `admin` | Todos los pedidos |
| `PATCH` | `/api/v1/admin/orders/{id}/status` | JWT `admin` | Cambia estado del pedido |

**Ejemplo — `POST /api/v1/orders/quote`**

```json
// request
{
  "items": [
    { "name": "Pez Betta - Macho", "variantId": "betta-negro", "price": 15000, "qty": 1 },
    { "name": "Pez Betta - Hembra", "variantId": "betta-rojo", "price": 17000, "qty": 1 }
  ]
}

// 200 OK
{
  "subtotal": 32000,
  "discount": 3200,
  "total": 28800,
  "appliedRules": [ { "rule": "descuento-pareja", "product": "Pez Betta", "pairs": 1 } ]
}
```

**Ejemplo — `POST /api/v1/orders/checkout` → 201 Created**

```json
{
  "id": 42,
  "number": "ORD-2026-00042",
  "tracking": "BGA-9F3K2X",
  "status": "pendiente",
  "subtotal": 32000,
  "discount": 3200,
  "total": 28800,
  "items": [ { "name": "Pez Betta - Macho", "variantLabel": "Negro", "price": 15000, "qty": 1 } ]
}
```

---

## 4. Convenciones transversales

| Tema | Decisión propuesta |
|---|---|
| Lenguaje | Java **21 LTS** |
| Framework | Spring Boot **3.5.x** (Web, Data JPA, Validation, Security) — evaluar 4.x si el equipo lo prefiere |
| BD | **MySQL 8** — una BD (o schema) por servicio: `db_auth`, `db_catalog`, `db_orders` |
| Migraciones | Flyway (script versionados en cada servicio, `V1__init.sql`, etc.) |
| Seguridad | JWT (HS256 o RS256) emitido por `auth-service`; roles `admin` / `usuario`; BCrypt |
| Validación | Jakarta Validation en DTOs de entrada (`@NotBlank`, `@Email`, `@Size`) |
| Errores | Formato estándar: `{ "status": 400, "error": "...", "message": "..." }` (handler `@ControllerAdvice`) |
| Versionado | Todas las rutas bajo `/api/v1/...` |
| Docs | springdoc-openapi → Swagger UI por servicio |
| Tests | JUnit 5 + Mockito + Testcontainers (MySQL) para integración |
| Estructura | Por servicio: `controller / service / repository / entity / dto / config / exception` |
| Inter-servicio | OpenFeign (declarativo) o `WebClient`; timeouts y reintentos configurados |
| Correlación | Header `X-Request-Id` propagado entre servicios para trazabilidad en logs |

**docker-compose de desarrollo (idea):**

```yaml
services:
  mysql-auth:    { image: mysql:8, environment: [MYSQL_DATABASE=db_auth],    ports: ["3307:3306"] }
  mysql-catalog: { image: mysql:8, environment: [MYSQL_DATABASE=db_catalog], ports: ["3308:3306"] }
  mysql-orders:  { image: mysql:8, environment: [MYSQL_DATABASE=db_orders],  ports: ["3309:3306"] }
```

---

## 5. Plan de implementación sugerido

| Fase | Qué se hace | Por qué en este orden |
|---|---|---|
| **0** | Estructura base, docker-compose con MySQL, plantilla Spring Boot común | Cimientos compartidos |
| **1** | **catalog-service** completo (+ datos seed de los 20 productos actuales) | Es el más simple y desbloquea a los otros dos |
| **2** | **auth-service** completo | Reemplaza contraseñas en texto plano; los demás servicios necesitan validar JWT |
| **3** | **order-service** completo | Depende de catálogo (stock) y auth (usuario del pedido) |
| **4** | Gateway + migración del frontend (reemplazar `contexts/` por clientes HTTP) | Integración final |
| **5** | Backlog (sección 6) | Según necesidad real |

**Migración del frontend (fase 4):** la UI y las 123 pruebas existentes se mantienen;
solo cambia la capa de datos: cada `Context` pasa a consumir su servicio vía `fetch`/cliente
API, manteniendo la misma interfaz pública (`useAuth()`, `useCart()`, etc.) para no romper
los componentes.

---

## 6. Microservicios futuros (backlog)

No incluidos en el lote inicial de 3, pero listos para crecer:

| Servicio | Cuándo tiene sentido | Nota |
|---|---|---|
| **inventory-service** | Múltiples sucursales/depósitos, reservas concurrentes, alertas de reposición | Es la frontera más natural para dividir: hoy el stock se extrae de `catalog-service` sin romper contratos |
| **notification-service** | Emails de confirmación, cambios de estado de pedido, tracking | Candidato natural a **RabbitMQ/Kafka** (eventos `OrderCreated`, `OrderShipped`) |
| **pricing-service** | Cupones, campañas, descuentos por temporada, precios B2B | Hoy la regla de pareja vive en `order-service`; se extrae cuando haya más reglas |
| **payment-service** | Integración con pasarela real (Webpay, Stripe, MercadoPago) | Hoy el checkout no cobra; separar evita acoplar dinero y pedidos |
| **search-service** | Búsqueda facetada, full-text, recomendaciones | Hoy el buscador del navbar basta con `GET /products/list?q=` de catalog |
| **media-service** | Uploads de imágenes desde el admin, CDN, variantes responsive | Hoy son 36 imágenes estáticas en `public/assets` |

---

## 7. Preguntas para el equipo

1. **Gateway desde el inicio o al final (fase 4)?** Se recomienda empezar sin gateway
   (frontend → servicios directo) y agregarlo cuando haya más de 3 consumidores.
2. **JWT simétrico (HS256) o asimétrico (RS256)?** HS256 es suficiente con servicios
   propios; RS256 si algún servicio externo debe validar tokens sin compartir el secreto.
3. **¿Carrito de invitado?** Hoy el carrito vive en `sessionStorage` sin usuario. Si se
   quiere conservar, `order-service` debe soportar carritos anónimos (por cookie/email).
4. **Monorepo o repo por servicio?** Se recomienda **monorepo multi-módulo** (Maven/Gradle)
   mientras el equipo sea pequeño: un solo PR para cambios cross-servicio.
5. **¿Mantenemos las claves de storage del frontend?** (`usuarios`, `bg_orders`, etc.)
   Solo importan si se quiere un plan de migración de datos de usuarios existentes.
6. **Autenticación inter-servicio:** además del JWT del usuario, ¿token de servicio
   (client credentials) para llamadas como `stock/reserve`? Recomendado sí, aunque sea
   un bearer interno simple.

---

## 8. Resumen ejecutivo

- **3 microservicios iniciales:** `auth-service` (identidad), `catalog-service`
  (productos + variantes + stock), `order-service` (carrito + checkout + pedidos).
- **Stack:** Java 21 + Spring Boot 3.5, MySQL 8 (una BD por servicio), JWT, Flyway.
- **Comunicación:** REST síncrono; broker de mensajes solo cuando aparezcan notificaciones.
- **El frontend no se reescribe:** solo cambia su capa de datos por clientes HTTP.
- **Orden:** catálogo → auth → orders → gateway/frontend.
- **Crece limpio:** inventory, notifications, pricing, payments y search son
  extracciones naturales sin romper los contratos iniciales.
