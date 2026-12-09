# Documentación de APIs — BG Aquarium

## Proyecto: BG Aquarium — 3 microservicios

| Campo | Valor |
| --- | --- |
| **Versión del documento** | 1.0 |
| **Fecha** | Diciembre 2026 |
| **Asignatura** | Desarrollo Fullstack II (DSY1104) — Evaluación Final Transversal |
| **Formato de especificación** | OpenAPI 3 (springdoc-openapi) |
| **Total de endpoints** | 36 |

---

## 1. Introducción

BG Aquarium expone su funcionalidad mediante **tres microservicios REST independientes**, cada uno con su propia base de datos MySQL y su propia documentación Swagger:

| Microservicio | Repositorio | Responsabilidad | Base de datos |
| --- | --- | --- | --- |
| **auth-service** | `thomyconhachedev/BG-Aquarium-AuthService` | Identidad, usuarios, roles y emisión de tokens | `db_auth` |
| **catalog-service** | `Scraax/BG-Aquarium-CatalogService` | Catálogo de productos, variantes y control de stock | `db_catalog` |
| **order-service** | `Santiago-GH/Microservicio_FullStack` | Carrito, cotización, checkout y seguimiento de pedidos | `db_orders` |

### Cómo acceder a la documentación viva
Cada servicio publica su documentación en su raíz (puerto `8080`):

```
GET /swagger-ui.html     →  Interfaz interactiva de Swagger
GET /v3/api-docs         →  Especificación OpenAPI 3 en JSON
```

---

## 2. Convenciones generales

### 2.1 Versionado
**Todas las rutas están versionadas bajo el prefijo `/api/v1`.** El prefijo se declara en el `@RequestMapping` de cada controller.

```
http://<host>:8080/api/v1/auth/login
http://<host>:8080/api/v1/products/list
http://<host>:8080/api/v1/orders/checkout
```

### 2.2 Formato de las respuestas
- **Éxito:** el recurso en sí (objeto o arreglo JSON), sin envoltorio.
- **Error:** un objeto JSON con la forma común `{ status, error, message }`.

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `status` | `int` | Código HTTP de estado |
| `error` | `string` | Frase estándar del estado (`"Bad Request"`, `"Not Found"`, …) |
| `message` | `string` | Mensaje descriptivo en español |
| `details` | `object` \| `array` \| `null` | **Opcional** — información adicional (errores de validación o conflictos de stock) |

> **Diferencia entre servicios:** el **auth-service** devuelve únicamente `{ status, error, message }`. El **catalog-service** y el **order-service** agregan el campo opcional `details`.

Ejemplo de error de validación (catalog y order):
```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Datos de entrada inválidos",
  "details": [
    { "field": "name", "message": "El nombre es obligatorio" }
  ]
}
```

Ejemplo de conflicto de stock (order-service):
```json
{
  "status": 409,
  "error": "Conflict",
  "message": "No hay stock suficiente para 'Pez Betta - Macho': disponible 0, pediste 2",
  "details": {
    "conflicts": [
      { "variantId": "betta-negro", "requested": 2, "available": 0 }
    ]
  }
}
```

### 2.3 Códigos HTTP utilizados

| Código | Significado | Cuándo se produce |
| --- | --- | --- |
| `200` | OK | Lectura o actualización exitosa |
| `201` | Created | Recurso creado (registro, producto, carrito, checkout) |
| `204` | No Content | Eliminación exitosa (DELETE de producto) |
| `400` | Bad Request | Validación de campos o cuerpo malformado |
| `401` | Unauthorized | Sin token, token inválido/expirado/revocado |
| `403` | Forbidden | Token válido pero rol insuficiente |
| `404` | Not Found | Recurso inexistente o no pertenece al usuario |
| `405` | Method Not Allowed | Método HTTP no soportado (order-service) |
| `409` | Conflict | Email duplicado, id duplicado, stock insuficiente, transición inválida |
| `500` | Internal Server Error | Error no controlado |
| `503` | Service Unavailable | catalog-service caído o con timeout (order-service) |

### 2.4 Cabeceras comunes

| Cabecera | Uso |
| --- | --- |
| `Content-Type: application/json` | Todas las peticiones con cuerpo |
| `Authorization: Bearer <jwt>` | Autenticación de usuario |
| `X-Internal-Token` | Comunicación **entre microservicios** (catalog-service) |
| `X-Internal-Key` | Comunicación **entre microservicios** (auth-service) |
| `X-Request-Id` | Correlación de solicitudes, propagada entre los tres servicios |
| `Location` | Devuelta en respuestas `201` con la ruta del recurso creado |

---

## 3. auth-service

**Base URL:** `http://<host>:8080/api/v1`
**Paquete:** `bg.inventory.auth`

### 3.1 Endpoints

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Pública | Autentica credenciales y emite un JWT |
| `POST` | `/api/v1/auth/register` | Pública | Crea la cuenta (primer usuario = `ADMIN`) y devuelve JWT |
| `POST` | `/api/v1/auth/logout` | Autenticado | Revoca el token JWT activo de la sesión |
| `POST` | `/api/v1/auth/service-token` | Pública | Emite un JWT de servicio (`rol = SERVICIO`) por client credentials |
| `GET` | `/api/v1/users/list` | `ADMIN` o `SERVICIO` | Lista completa de usuarios |
| `GET` | `/api/v1/users/me` | Autenticado | Perfil del usuario autenticado |
| `GET` | `/api/v1/users/{id}` | `ADMIN` o `SERVICIO` | Usuario por ID |
| `GET` | `/api/v1/users/batch?ids=` | `ADMIN` o `SERVICIO` | Varios usuarios por lista de IDs |
| `GET` | `/api/v1/users/findById/{id}` | `ADMIN` | Usuario por ID (ruta alternativa) |
| `GET` | `/api/v1/users/findByEmail/{email}` | `ADMIN` | Usuario por email |
| `GET` | `/api/v1/users/internal/email/{email}` | Clave interna | Consulta interna entre servicios (incluye `passwordHash`) |
| `PATCH` | `/api/v1/users/update/{id}` | `ADMIN` | Actualización parcial de nombre/email/password |
| `PATCH` | `/api/v1/users/changeRole/{id}` | `ADMIN` | Cambia el rol de un usuario |
| `PUT` | `/api/v1/users/{id}/role` | `ADMIN` | Cambia el rol (variante PUT) |
| `DELETE` | `/api/v1/users/eliminar/{id}` | `ADMIN` | Elimina un usuario |

---

### 3.2 `POST /api/v1/auth/login`

**Cuerpo:**
| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `email` | `string` | ✅ | `@NotBlank`, `@Email` |
| `password` | `string` | ✅ | `@NotBlank` |

```json
{ "email": "ana@bgaquarium.cl", "password": "Secreto123" }
```

**Respuesta `200` — `AuthResponse`:**
| Campo | Tipo | Notas |
| --- | --- | --- |
| `token` | `string` | JWT firmado (HS256) |
| `tokenType` | `string` | Siempre `"Bearer"` |
| `expiresIn` | `long` | Segundos (86400 = 24 h) |
| `user.id` | `long` | |
| `user.nombre` | `string` | |
| `user.email` | `string` | |
| `user.rol` | `enum` | `ADMIN` \| `USUARIO` |

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJhbmFAYmdhcXVhcml1bS5jbCIsIm5vbWJyZSI6IkFuYSIsInJvbCI6IkFETUlOIiwiaWF0IjoxNzY1MzAwMDAwLCJleHAiOjE3NjUzODY0MDB9.firma-hs256",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": { "id": 1, "nombre": "Ana", "email": "ana@bgaquarium.cl", "rol": "ADMIN" }
}
```

**Códigos:** `200` éxito · `400` validación · `401` credenciales inválidas · `500` error interno

```json
{ "status": 401, "error": "Unauthorized", "message": "Credenciales inválidas" }
```

---

### 3.3 `POST /api/v1/auth/register`

**Cuerpo:**
| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `nombre` | `string` | ✅ | `@NotBlank` |
| `email` | `string` | ✅ | `@NotBlank`, `@Email` |
| `password` | `string` | ✅ | `@NotBlank`, `@Size(min = 8)` |

```json
{ "nombre": "Ana", "email": "ana@bgaquarium.cl", "password": "Secreto123" }
```

**Respuesta:** mismo `AuthResponse` que login.

**Códigos:** `201` creado · `400` validación · `409` email duplicado · `500`

```json
{ "status": 409, "error": "Conflict", "message": "Ya existe un usuario con el email: ana@bgaquarium.cl" }
```

---

### 3.4 `POST /api/v1/auth/logout`

| Elemento | Valor |
| --- | --- |
| Cuerpo | Ninguno |
| Cabecera | `Authorization: Bearer <jwt>` |
| Respuesta | `200` con cuerpo vacío |

**Códigos:** `200` token revocado · `401` token inválido/expirado/ya revocado · `403` sin cabecera `Authorization`

---

### 3.5 `POST /api/v1/auth/service-token`

**Cuerpo:**
| Campo | Tipo | Requerido |
| --- | --- | --- |
| `clientId` | `string` | ✅ |
| `clientSecret` | `string` | ✅ |

**Respuesta `200`:**
```json
{ "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...", "tokenType": "Bearer", "expiresIn": 86400 }
```

**Códigos:** `200` · `400` validación · `401` credenciales de servicio incorrectas · `500`

---

### 3.6 `GET /api/v1/users/list`

Sin parámetros. **Respuesta `200`:**
```json
[
  { "id": 1, "nombre": "Ana", "email": "ana@bgaquarium.cl", "rol": "ADMIN" },
  { "id": 2, "nombre": "Luis", "email": "luis@bgaquarium.cl", "rol": "USUARIO" }
]
```
**Códigos:** `200` (aunque la lista esté vacía) · `401`/`403` · `500`

> ⚠️ La anotación Swagger declara `204` cuando no hay usuarios, pero el código siempre responde `200`.

---

### 3.7 `GET /api/v1/users/me`

Sin parámetros; lee el email desde el atributo de request inyectado por el filtro JWT.

**Respuesta `200`:** `{ "id": 1, "nombre": "Ana", "email": "ana@bgaquarium.cl", "rol": "ADMIN" }`
**Códigos:** `200` · `404` usuario no encontrado · `401`/`403` · `500`

---

### 3.8 Consultas de usuario

| Endpoint | Parámetro | Respuesta `200` | Códigos |
| --- | --- | --- | --- |
| `GET /users/{id}` | `id` (path, `long`) | `UserResponse` | `200`, `404`, `401/403`, `500` |
| `GET /users/batch` | `ids` (query, lista, **requerido**) | `UserResponse[]` | `200`, `401/403`, `500` |
| `GET /users/findById/{id}` | `id` (path) | `UserResponse` | `200`, `404`, `401/403`, `500` |
| `GET /users/findByEmail/{email}` | `email` (path) | `UserResponse` | `200`, `404`, `401/403`, `500` |
| `GET /users/internal/email/{email}` | `email` (path) + header `X-Internal-Key` | `UserInternalResponse` (incluye `passwordHash`) | `200`, `401` clave incorrecta, `404`, `500` |

**Ejemplo `UserInternalResponse`:**
```json
{
  "id": 1, "nombre": "Ana", "email": "ana@bgaquarium.cl",
  "rol": "ADMIN",
  "passwordHash": "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
}
```

---

### 3.9 Gestión de usuarios (solo ADMIN)

#### `PATCH /api/v1/users/update/{id}`
Cuerpo `UpdateUserRequest` — todos los campos opcionales (actualización parcial):
| Campo | Tipo | Notas |
| --- | --- | --- |
| `nombre` | `string` | opcional |
| `email` | `string` | `@Email`, opcional |
| `password` | `string` | opcional; se hashea con BCrypt si se envía |

```json
{ "nombre": "Ana Pérez", "email": "ana.nueva@bgaquarium.cl", "password": "NuevaClave123" }
```
**Códigos:** `200` · `400` validación · `404` · `500` (+ `401`/`403`)

#### `PATCH /api/v1/users/changeRole/{id}` y `PUT /api/v1/users/{id}/role`
Cuerpo `ChangeRoleRequest`:
| Campo | Tipo | Requerido | Valores |
| --- | --- | --- | --- |
| `rol` | `enum` | ✅ | `ADMIN` \| `USUARIO` |

```json
// request
{ "rol": "USUARIO" }
// respuesta 200
{ "id": 2, "email": "luis@bgaquarium.cl", "rol": "USUARIO" }
```
**Códigos:** `200` · `400` rol inválido · `404` · **`409`** usuario es el único administrador · `500`

```json
{
  "status": 409, "error": "Conflict",
  "message": "El usuario con id 2 es el único administrador y no puede ser degradado ni eliminado"
}
```

#### `DELETE /api/v1/users/eliminar/{id}`
**Códigos:** `200` (cuerpo: `"Usuario eliminado exitosamente"`) · `404` · `409` único administrador · `500`

---

### 3.10 Manejador de errores (auth-service)

`GlobalExceptionHandler` (`@RestControllerAdvice`) con DTO `ErrorResponse` = `{ status, error, message }`.

| Excepción | HTTP | `message` |
| --- | --- | --- |
| `InvalidCredentialsException` | `401` | `"Credenciales inválidas"` |
| `UsuarioNotFoundException` | `404` | `"Usuario con id N no encontrado"` |
| `EmailDuplicadoException` | `409` | `"Ya existe un usuario con el email: X"` |
| `UltimoAdminException` | `409` | `"El usuario con id N es el único administrador y no puede ser degradado ni eliminado"` |
| `MethodArgumentNotValidException` | `400` | `"campo: mensaje, campo2: mensaje2"` |
| `Exception` | `500` | `"Error interno del servidor"` |

> El filtro `JwtAuthenticationFilter` devuelve `401` **con cuerpo vacío** cuando el token es inválido, expirado o revocado. Si no se envía cabecera `Authorization`, Spring Security responde `403` con cuerpo vacío.

---

## 4. catalog-service

**Base URL:** `http://<host>:8080/api/v1`
**Paquete:** `com.BG_Aquarium.CatalogService`

### 4.1 Endpoints

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| `GET` | `/api/v1/categories/list` | Pública | Lista las categorías |
| `GET` | `/api/v1/products/list` | Pública | Listado de productos con filtro y búsqueda |
| `GET` | `/api/v1/products/{id}` | Pública | Detalle de producto con variantes |
| `POST` | `/api/v1/products/create` | `ADMIN` | Crea un producto con sus variantes |
| `PUT` | `/api/v1/products/{id}` | `ADMIN` | Actualiza un producto |
| `DELETE` | `/api/v1/products/{id}` | `ADMIN` | Elimina un producto |
| `PATCH` | `/api/v1/variants/{variantId}/stock` | `ADMIN` | Ajuste de stock por variante |
| `POST` | `/api/v1/stock/reserve` | Clave interna | Reserva stock de forma atómica e idempotente |
| `POST` | `/api/v1/stock/release` | Clave interna | Libera stock previamente reservado |

---

### 4.2 `GET /api/v1/categories/list`

Sin parámetros. **Respuesta `200`:**
```json
[
  { "id": "categoria-dulce", "title": "Peces de agua dulce" },
  { "id": "categoria-salada", "title": "Peces de agua salada" }
]
```
**Códigos:** `200` · `401` (si se envía un JWT inválido) · `500`

---

### 4.3 `GET /api/v1/products/list`

**Query params:**
| Nombre | Tipo | Requerido | Descripción |
| --- | --- | --- | --- |
| `category` | `string` | ❌ | Filtra por id de categoría |
| `q` | `string` | ❌ | Búsqueda de texto libre |

**Respuesta `200` — `ProductResponse[]`:**
| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | `string` | Slug único, ej. `"betta"` |
| `name` | `string` | |
| `categoryId` | `string` | |
| `img` | `string` | Ruta de imagen |
| `desc` | `string` | Descripción larga |
| `size`, `difficulty`, `temp`, `origin`, `ph`, `food`, `compat`, `avail` | `string` | Atributos de la especie |
| `price` | `integer` | Solo si el producto tiene una única variante; si no, `null` |
| `soldOut` | `boolean` | `true` si todo el stock es 0 |
| `variants` | `array` | `[{ id, label, price, img, stock }]` |

```json
[
  {
    "id": "betta",
    "name": "Pez Betta",
    "categoryId": "categoria-dulce",
    "img": "/assets/variante_betta_negro.jpg",
    "desc": "El Pez Betta, conocido también como pez luchador de Siam...",
    "size": "7 cm", "difficulty": "Fácil", "temp": "24-28°C",
    "origin": "Sudeste Asiático", "ph": "6.0-7.5",
    "food": "Escamas, gránulos y alimento vivo",
    "compat": "Pacífico, no con otros bettas machos",
    "avail": "En stock",
    "price": null,
    "soldOut": false,
    "variants": [
      { "id": "betta-negro", "label": "Negro", "price": 15000, "img": "/assets/variante_betta_negro.jpg", "stock": 15 },
      { "id": "betta-rojo", "label": "Rojo", "price": 17000, "img": "/assets/variante_betta_rojo.jpg", "stock": 0 }
    ]
  }
]
```
**Códigos:** `200` · `500`

---

### 4.4 `GET /api/v1/products/{id}`

| Parámetro | Tipo | Requerido |
| --- | --- | --- |
| `id` | `string` (path) | ✅ |

**Respuesta `200`:** un `ProductResponse`.
**Códigos:** `200` · `404` · `500`

```json
{ "status": 404, "error": "Not Found", "message": "Producto no encontrado: no-existe" }
```

---

### 4.5 `POST /api/v1/products/create`

**Cuerpo — `ProductRequest`:**
| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `id` | `string` | ❌ | `@Size(max = 60)`; si se omite se genera el slug desde `name` |
| `name` | `string` | ✅ | `@NotBlank`, `@Size(max = 160)` |
| `categoryId` | `string` | ✅ | `@NotBlank` |
| `img`, `desc`, `size`, `difficulty`, `temp`, `origin`, `ph`, `food`, `compat`, `avail` | `string` | ❌ | — |
| `variants` | `array` | ❌ | `@Valid` anidado |

**Cada variante — `VariantRequest`:**
| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `id` | `string` | ❌ | se genera si se omite |
| `label` | `string` | ✅ | `@NotBlank` |
| `price` | `integer` | ✅ | `@NotNull`, `@Min(0)` |
| `img` | `string` | ❌ | — |
| `stock` | `integer` | ❌ | `@Min(0)` |

```json
{
  "id": "betta",
  "name": "Pez Betta",
  "categoryId": "categoria-dulce",
  "img": "/assets/variante_betta_negro.jpg",
  "desc": "El Pez Betta, conocido también como pez luchador de Siam.",
  "size": "7 cm", "difficulty": "Fácil", "temp": "24-28°C",
  "origin": "Sudeste Asiático", "ph": "6.0-7.5",
  "food": "Escamas, gránulos y alimento vivo",
  "compat": "Pacífico, no con otros bettas machos",
  "avail": "En stock",
  "variants": [
    { "label": "Negro", "price": 15000, "img": "/assets/variante_betta_negro.jpg", "stock": 15 }
  ]
}
```

**Códigos:** `201` creado (con cabecera `Location`) · `400` validación · `404` categoría inexistente · **`409`** id de producto duplicado · `401`/`403` · `500`

```json
{
  "status": 400, "error": "Bad Request", "message": "Datos de entrada inválidos",
  "details": [ { "field": "name", "message": "El nombre es obligatorio" } ]
}
```

> ⚠️ El header `Location` se construye con `fromCurrentRequest().path("/{id}")`, por lo que apunta a `/api/v1/products/create/{id}` en lugar de `/api/v1/products/{id}`.

---

### 4.6 `PUT /api/v1/products/{id}`

Mismo cuerpo que `create`. **Respuesta `200` → `ProductResponse`.**
**Códigos:** `200` · `400` · `404` (producto o categoría) · `401`/`403` · `500`

> Si `variants` se envía como `null` no se modifican; una lista presente **reemplaza** la anterior (las variantes ausentes se eliminan).

### 4.7 `DELETE /api/v1/products/{id}`
**Respuesta:** `204 No Content` (cuerpo vacío).
**Códigos:** `204` · `404` · `401`/`403` · `500`

---

### 4.8 `PATCH /api/v1/variants/{variantId}/stock`

| Parámetro | Tipo | Requerido |
| --- | --- | --- |
| `variantId` | `string` (path) | ✅ |
| `stock` | `integer` (body) | ✅ — `@NotNull`, `@Min(0)`; valor **absoluto** |

```json
// request
{ "stock": 12 }
// respuesta 200
{ "id": "betta-negro", "label": "Negro", "price": 15000, "img": "/assets/variante_betta_negro.jpg", "stock": 12 }
```
**Códigos:** `200` · `400` · `404` variante inexistente · `401`/`403` · `500`

---

### 4.9 `POST /api/v1/stock/reserve` (interno)

Cabecera requerida: `X-Internal-Token: <internal.api.key>` (o `Authorization: Bearer <internal.api.key>`).

**Cuerpo — `StockReserveRequest`:**
| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `items` | `array` | ✅ | `@NotEmpty`, `@Valid` |
| `reserveKey` | `string` | ❌ | `@Size(max = 64)` — clave de idempotencia |
| `items[].variantId` | `string` | ✅ | `@NotBlank` |
| `items[].qty` | `integer` | ✅ | `@NotNull`, `@Min(1)` |

```json
{
  "items": [
    { "variantId": "betta-negro", "qty": 2 },
    { "variantId": "globo-fahaka", "qty": 1 }
  ],
  "reserveKey": "9f2c1a7b4e5d8c3f0a1b2c3d4e5f6a7b"
}
```

**Respuesta `200`:** `{ "reserved": true, "conflicts": [] }`
**Respuesta `409`:** no se descuenta nada
```json
{
  "reserved": false,
  "conflicts": [ { "variantId": "globo-fahaka", "requested": 1, "available": 0 } ]
}
```
**Códigos:** `200` · `400` · `401` token interno inválido · `409` conflicto de stock · `500`

> **Idempotencia:** si la misma `reserveKey` se envía dos veces, la segunda responde `200` sin descontar de nuevo.

### 4.10 `POST /api/v1/stock/release` (interno)

Cuerpo igual al de `reserve` pero **sin** `reserveKey`. Libera (incrementa) stock.
**Códigos:** `200` `{ "released": true }` · `400` · `401` · `404` variante inexistente (todo o nada) · `500`

---

### 4.11 Manejador de errores (catalog-service)

DTO `ErrorResponse` = `{ status, error, message, details? }`.

| Excepción | HTTP | `message` |
| --- | --- | --- |
| `NotFoundException` | `404` | mensaje de la excepción |
| `ConflictException` | `409` | id duplicado o referencia inválida |
| `StockConflictException` | `409` | **no** usa `ErrorResponse`: devuelve `StockReserveResponse{false, conflicts}` |
| `MethodArgumentNotValidException` | `400` | `"Datos de entrada inválidos"` + `details[]` |
| `HttpMessageNotReadableException` | `400` | `"El cuerpo de la solicitud es inválido"` |
| `MethodArgumentTypeMismatchException` | `400` | `"Parámetro inválido: <nombre>"` |
| `DataIntegrityViolationException` | `409` | `"La operación viola una restricción de integridad"` |
| `Exception` | `500` | `"Error interno del servidor"` |

**Seguridad:**
- `401` → `{"status":401,"error":"Unauthorized","message":"Se requiere un JWT válido emitido por auth-service"}`
- `403` → `{"status":403,"error":"Forbidden","message":"Se requiere rol admin para esta operación"}`
- `401` (token interno) → `"Token interno inválido o ausente"`

---

## 5. order-service

**Base URL:** `http://<host>:8080/api/v1`
**Paquete:** `cl.bgaquarium.orderservice`

### 5.1 Endpoints

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| `GET` | `/api/v1/cart/current` | `ADMIN` o `USUARIO` | Carrito del usuario |
| `POST` | `/api/v1/cart/items` | `ADMIN` o `USUARIO` | Agrega un ítem al carrito |
| `PUT` | `/api/v1/cart/items/{id}` | `ADMIN` o `USUARIO` | Cambia la cantidad de un ítem |
| `DELETE` | `/api/v1/cart/items/{id}` | `ADMIN` o `USUARIO` | Elimina un ítem |
| `DELETE` | `/api/v1/cart/clear` | `ADMIN` o `USUARIO` | Vacía el carrito |
| `POST` | `/api/v1/orders/quote` | `ADMIN` o `USUARIO` | Calcula totales sin crear la orden |
| `POST` | `/api/v1/orders/checkout` | `ADMIN` o `USUARIO` | Reserva stock y crea el pedido |
| `GET` | `/api/v1/orders/mine` | `ADMIN` o `USUARIO` | Historial de pedidos del usuario |
| `GET` | `/api/v1/orders/{id}` | `ADMIN` o `USUARIO` | Detalle de un pedido propio |
| `GET` | `/api/v1/orders/{id}/tracking` | `ADMIN` o `USUARIO` | Seguimiento con historial de estados |
| `GET` | `/api/v1/admin/orders/list` | `ADMIN` o `SERVICIO` | Listado global (filtro opcional por estado) |
| `PATCH` | `/api/v1/admin/orders/{id}/status` | `ADMIN` | Cambia el estado de un pedido |

---

### 5.2 `GET /api/v1/cart/current`

Sin parámetros; el usuario se obtiene del JWT.

**Respuesta `200` — `CartResponse`:**
| Campo | Tipo |
| --- | --- |
| `id` | `long` (`null` si el carrito está vacío) |
| `userId` | `long` (`null` si vacío) |
| `items` | `array` de `CartItemResponse` |
| `itemsCount` | `int` |
| `subtotal` | `int` |
| `discount` | `int` |
| `total` | `int` |

`CartItemResponse`: `{ id, name, variantId, variantLabel, price, qty, img, subtotal }`

```json
{
  "id": 7, "userId": 2,
  "items": [
    { "id": 15, "name": "Pez Betta - Macho", "variantId": "betta-negro", "variantLabel": "Negro",
      "price": 15000, "qty": 2, "img": "/assets/variante_betta_negro.jpg", "subtotal": 30000 }
  ],
  "itemsCount": 2, "subtotal": 30000, "discount": 0, "total": 30000
}
```
**Códigos:** `200` · `401` · `403` · `500`

---

### 5.3 `POST /api/v1/cart/items`

**Cuerpo — `AddCartItemRequest`:**
| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `name` | `string` | ❌ | `@Size(max = 160)` |
| `variantId` | `string` | ❌ | `@Size(max = 60)` |
| `price` | `integer` | ❌ | aceptado por compatibilidad; el precio autoritativo lo da catalog-service |
| `img` | `string` | ❌ | `@Size(max = 255)` |
| `qty` | `integer` | ✅ | `@NotNull`, `@Min(1)`, `@Max(1000)` |

```json
{ "name": "Pez Betta - Macho", "variantId": "betta-negro", "price": 15000, "img": "/assets/variante_betta_negro.jpg", "qty": 2 }
```

**Respuesta `201`** con cabecera `Location: /api/v1/cart/current` y el `CartResponse` completo.

**Códigos:** `201` · `400` · `404` variante/producto inexistente · **`409`** stock insuficiente · **`503`** catálogo no disponible · `401`/`403` · `500`

```json
{
  "status": 503, "error": "Service Unavailable",
  "message": "El catálogo no está disponible. Intenta nuevamente en unos segundos.",
  "details": null
}
```

### 5.4 `PUT /api/v1/cart/items/{id}`

| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `qty` | `integer` | ✅ | `@NotNull`, `@Min(1)`, `@Max(1000)` |

```json
{ "qty": 3 }
```
**Códigos:** `200` · `400` · `404` · `409` · `503` · `401`/`403` · `500`

### 5.5 `DELETE /api/v1/cart/items/{id}` → `200` con el `CartResponse` restante · `404`
### 5.6 `DELETE /api/v1/cart/clear` → `200` con `CartResponse.empty()` · `401`/`403`

---

### 5.7 `POST /api/v1/orders/quote`

**Cuerpo — `QuoteRequest`:** `items` (**requerido**, `@NotEmpty`)
| Campo por ítem | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `name` | `string` | ✅ | `@NotBlank`, `@Size(max = 160)` |
| `variantId` | `string` | ❌ | `@Size(max = 60)` |
| `price` | `integer` | ✅ | `@NotNull`, `@Min(0)` |
| `qty` | `integer` | ✅ | `@NotNull`, `@Min(1)` |

```json
{
  "items": [
    { "name": "Pez Betta - Macho", "variantId": "betta-negro", "price": 15000, "qty": 1 },
    { "name": "Pez Betta - Hembra", "variantId": "betta-rojo", "price": 17000, "qty": 1 }
  ]
}
```

**Respuesta `200` — `QuoteResponse`:**
| Campo | Tipo |
| --- | --- |
| `subtotal` | `int` |
| `discount` | `int` |
| `total` | `int` |
| `appliedRules` | `[{ rule, product, pairs }]` |

```json
{
  "subtotal": 32000, "discount": 3200, "total": 28800,
  "appliedRules": [ { "rule": "descuento-pareja", "product": "Pez Betta", "pairs": 1 } ]
}
```
**Códigos:** `200` · `400` · `401`/`403` · `500`

> Este endpoint **no** consulta catalog-service: es una estimación con los precios enviados por el cliente.

---

### 5.8 `POST /api/v1/orders/checkout`

**Cuerpo — `CheckoutRequest` (opcional):** los campos faltantes se completan con el perfil del JWT.

| Campo | Tipo | Requerido | Validaciones |
| --- | --- | --- | --- |
| `nombre` | `string` | ❌ | `@Size(max = 160)` |
| `email` | `string` | ❌ | `@Email`, `@Size(max = 160)` |
| `direccion` | `string` | ❌ | `@Size(max = 255)` |
| `telefono` | `string` | ❌ | `@Size(max = 40)` |

```json
{
  "nombre": "Ana Pérez",
  "email": "ana@bgaquarium.cl",
  "direccion": "Av. Libertador 1234, Santiago",
  "telefono": "+56 9 8765 4321"
}
```

**Respuesta `201`** con cabecera `Location: /api/v1/orders/{id}`:

**`OrderResponse`:**
| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | `long` | |
| `number` | `string` | Correlativo único, ej. `ORD-2026-00042` |
| `tracking` | `string` | Código único, ej. `BGA-9F3K2X` |
| `status` | `enum` | `pendiente` \| `pagado` \| `enviado` \| `entregado` \| `cancelado` |
| `subtotal`, `discount`, `total` | `int` | |
| `itemsCount` | `int` | |
| `emailUsuario`, `nombreCliente`, `direccion`, `telefono` | `string` | |
| `date` | `string` | Formato `dd-MM-yyyy HH:mm` (hora de Santiago) |
| `createdAt`, `updatedAt` | `Instant` | |
| `items` | `array` | `[{ name, variantId, variantLabel, price, qty, subtotal }]` |

```json
{
  "id": 42, "number": "ORD-2026-00042", "tracking": "BGA-9F3K2X", "status": "pendiente",
  "subtotal": 32000, "discount": 3200, "total": 28800, "itemsCount": 2,
  "emailUsuario": "ana@bgaquarium.cl", "nombreCliente": "Ana Pérez",
  "direccion": "Av. Libertador 1234, Santiago", "telefono": "+56 9 8765 4321",
  "date": "09-12-2026 14:30",
  "createdAt": "2026-12-09T17:30:00Z", "updatedAt": "2026-12-09T17:30:00Z",
  "items": [
    { "name": "Pez Betta - Macho", "variantId": "betta-negro", "variantLabel": "Negro",
      "price": 15000, "qty": 1, "subtotal": 15000 },
    { "name": "Pez Betta - Hembra", "variantId": "betta-rojo", "variantLabel": "Rojo",
      "price": 17000, "qty": 1, "subtotal": 17000 }
  ]
}
```

**Códigos:**

| Código | Condición |
| --- | --- |
| `201` | Pedido creado, stock reservado y carrito vaciado |
| `400` | `"Tu carrito está vacío"` o falta el claim `email` en el token |
| `401` | Token de servicio o JWT inválido |
| `403` | Rol insuficiente |
| `404` | Recurso inexistente |
| **`409`** | Stock insuficiente — **no se crea la orden** y el carrito queda intacto |
| **`503`** | catalog-service caído o con timeout |
| `500` | Error interno |

---

### 5.9 Consultas de pedidos

| Endpoint | Parámetro | Respuesta | Códigos |
| --- | --- | --- | --- |
| `GET /orders/mine` | — | `OrderResponse[]` (puede ser `[]`) | `200`, `401/403`, `500` |
| `GET /orders/{id}` | `id` (path, `long`) | `OrderResponse` | `200`, **`404`** (no existe o no es del usuario), `401/403`, `500` |
| `GET /orders/{id}/tracking` | `id` (path) | `TrackingResponse` | `200`, `404`, `401/403`, `500` |

**`TrackingResponse`:**
```json
{
  "number": "ORD-2026-00042",
  "tracking": "BGA-9F3K2X",
  "status": "pagado",
  "createdAt": "2026-12-09T17:30:00Z",
  "updatedAt": "2026-12-09T18:05:00Z",
  "history": [
    { "status": "pendiente", "changedAt": "2026-12-09T17:30:00Z", "changedBy": "ana@bgaquarium.cl" },
    { "status": "pagado", "changedAt": "2026-12-09T18:05:00Z", "changedBy": "admin@bgaquarium.cl" }
  ]
}
```

> El endpoint `GET /orders/{id}` responde el **mismo mensaje** `404` tanto si el pedido no existe como si no pertenece al usuario, para evitar la enumeración de identificadores.

---

### 5.10 Endpoints administrativos

#### `GET /api/v1/admin/orders/list`
| Parámetro | Tipo | Requerido | Valores |
| --- | --- | --- | --- |
| `status` | `enum` (query) | ❌ | `pendiente`, `pagado`, `enviado`, `entregado`, `cancelado` |

**Respuesta `200`:** `OrderResponse[]`
**Códigos:** `200` · **`400`** `"Valor inválido para el parámetro 'status'"` · `401`/`403` · `500`

#### `PATCH /api/v1/admin/orders/{id}/status`
| Campo | Tipo | Requerido | Valores |
| --- | --- | --- | --- |
| `status` | `enum` (body) | ✅ | `pendiente`, `pagado`, `enviado`, `entregado`, `cancelado` |

```json
// request
{ "status": "pagado" }
// respuesta 200 → OrderResponse actualizado
```

**Máquina de estados:**

```
pendiente ──▶ pagado ──▶ enviado ──▶ entregado
    │           │
    └──▶ cancelado ◀──┘
```

| Estado | Transiciones permitidas |
| --- | --- |
| `pendiente` | `pagado`, `cancelado` |
| `pagado` | `enviado`, `cancelado` |
| `enviado` | `entregado` |
| `entregado` | ninguna |
| `cancelado` | ninguna |

**Códigos:** `200` · `400` validación · `404` pedido inexistente · **`409`** transición inválida · `401`/`403` · `500`

```json
{
  "status": 409, "error": "Conflict",
  "message": "Transición de estado no válida: pendiente → entregado"
}
```

> Un token de servicio (`SERVICIO`) **puede** usar `GET /admin/orders/list` pero recibe `403` en `PATCH`.

---

### 5.11 Manejador de errores (order-service)

DTO `ApiError` = `{ status, error, message, details? }`.

| Excepción | HTTP | `details` | Condición |
| --- | --- | --- | --- |
| `ResourceNotFoundException` | `404` | `null` | Recurso inexistente o no pertenece al usuario |
| `UnauthorizedException` | `401` | `null` | Sin sesión o token de servicio donde se exige usuario |
| `BusinessException` | `400` | `null` | Carrito vacío / falta claim `email` |
| `ConflictException` | `409` | `null` | Transición de estado inválida |
| `StockConflictException` | `409` | `{ conflicts: [...] }` | Stock insuficiente |
| `CatalogUnavailableException` | `503` | `null` | catalog-service caído |
| `MethodArgumentNotValidException` | `400` | `null` | `"campo: mensaje"` |
| `HttpMessageNotReadableException` | `400` | `null` | `"Cuerpo de la petición inválido o mal formado"` |
| `MethodArgumentTypeMismatchException` | `400` | `null` | `"Valor inválido para el parámetro 'x'"` |
| `HttpRequestMethodNotSupportedException` | `405` | `null` | `"Método HTTP no soportado para este recurso"` |
| `NoResourceFoundException` | `404` | `null` | `"Recurso no encontrado"` |
| `Exception` | `500` | `null` | `"Error interno del servidor"` |

**Seguridad:**
- `401` → `{"status":401,"error":"Unauthorized","message":"Debes iniciar sesión para continuar"}` (u otros mensajes según el caso)
- `403` → `{"status":403,"error":"Forbidden","message":"No tienes permiso para realizar esta operación"}`

---

## 6. Seguridad

### 6.1 Token JWT
Los tres servicios comparten el mismo secreto y validan tokens **HS256**.

**Claims emitidos por auth-service:**

| Claim | Tipo | Descripción |
| --- | --- | --- |
| `sub` | `string` | ID del usuario (o `clientId` en tokens de servicio) |
| `email` | `string` | Email del usuario |
| `nombre` | `string` | Nombre del usuario |
| `rol` | `string` | `ADMIN` \| `USUARIO` \| `SERVICIO` |
| `iat` | `number` | Fecha de emisión (segundos) |
| `exp` | `number` | Expiración (segundos) — **24 horas** |

**Mapeo a autoridades Spring Security:** el claim `rol` se convierte en `"ROLE_" + rol` → `ROLE_ADMIN`, `ROLE_USUARIO`, `ROLE_SERVICIO`.

### 6.2 Uso del token
```
Authorization: Bearer <token>
```

### 6.3 Revocación
auth-service guarda cada token emitido en la tabla `tokenauth`. El filtro exige que el token esté activo en esa tabla (salvo los tokens `SERVICIO`). Al cerrar sesión, `POST /api/v1/auth/logout` elimina el registro y el token deja de ser válido aunque no haya expirado.

### 6.4 Comunicación entre servicios
No se usan JWT de usuario entre microservicios, sino una **clave interna compartida**:

| Servicio | Cabecera | Protege |
| --- | --- | --- |
| catalog-service | `X-Internal-Token` (o `Authorization: Bearer <clave>`) | `POST /stock/reserve`, `POST /stock/release` |
| auth-service | `X-Internal-Key` | `GET /users/internal/email/{email}` |

Además, order-service envía la cabecera `X-Request-Id` a catalog-service para correlacionar la traza de una petición de extremo a extremo.

---

## 7. Cobertura de endpoints por el frontend

| Módulo del frontend | Endpoints consumidos |
| --- | --- |
| `src/api/authApi.js` | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /users/me`, `GET /users/list`, `PUT /users/{id}/role` |
| `src/api/catalogApi.js` | `GET /categories/list`, `GET /products/list`, `GET /products/{id}` |
| `src/api/cartApi.js` | `GET /cart/current`, `POST /cart/items`, `PUT /cart/items/{id}`, `DELETE /cart/items/{id}`, `DELETE /cart/clear` |
| `src/api/ordersApi.js` | `POST /orders/quote`, `POST /orders/checkout`, `GET /orders/mine`, `GET /orders/{id}`, `GET /orders/{id}/tracking`, `GET /admin/orders/list`, `PATCH /admin/orders/{id}/status` |

> El frontend **no** consume todavía los endpoints de gestión de productos (`POST/PUT/DELETE /products`) ni los de usuarios (`PATCH/DELETE /users`) — la interfaz administrativa correspondiente está pendiente.

---

## 8. Anexo: exportar la especificación OpenAPI

Cuando los microservicios estén desplegados, la especificación OpenAPI puede exportarse con:

```bash
# auth-service
curl -s http://<host-auth>:8080/v3/api-docs -o docs/openapi/auth-service.json

# catalog-service
curl -s http://<host-catalog>:8080/v3/api-docs -o docs/openapi/catalog-service.json

# order-service
curl -s http://<host-order>:8080/v3/api-docs -o docs/openapi/order-service.json
```

Las tres especificaciones se sirven también desde `/swagger-ui.html` para probar los endpoints de forma interactiva.

---

_Documento de APIs v1.0 — entregable oficial de la Evaluación Final Transversal (DSY1104)._
