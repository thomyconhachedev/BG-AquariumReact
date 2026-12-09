# ERS — Especificación de Requisitos del Software
## Proyecto: BG Aquarium (SPA React + Microservicios)

| Campo | Valor |
| --- | --- |
| **Nombre del sistema** | BG Aquarium — Tienda de acuarística (Single Page Application) |
| **Versión del documento** | 2.0 (Evaluación Final Transversal) |
| **Fecha** | Diciembre 2026 |
| **Asignatura** | Desarrollo Fullstack II (DSY1104) — Evaluación Final Transversal (ET) |
| **Stack frontend** | React 19 + Vite 8 + React Router v7 + Bootstrap 5 |
| **Stack backend** | Spring Boot (Java 21) + MySQL 8 + JWT + springdoc-openapi |
| **Repositorio frontend** | https://github.com/thomyconhachedev/BG-AquariumReact |
| **Repositorios backend** | https://github.com/thomyconhachedev/BG-Aquarium-AuthService · https://github.com/Scraax/BG-Aquarium-CatalogService · https://github.com/Santiago-GH/Microservicio_FullStack |

---

## 0. Equipo

| Integrante | Rol en el proyecto | Repositorio principal |
| --- | --- | --- |
| **Santiago Garcia-Huidobro** | Backend — order-service (carrito, checkout, pedidos, tracking) | `Microservicio_FullStack` |
| **Simon Verdejo** | Backend — catalog-service (catálogo, variantes, control de stock) | `BG-Aquarium-CatalogService` |
| **Thomas Martinez** | Frontend React, auth-service y documentación | `BG-AquariumReact`, `BGInventory` |

> El repositorio de frontend registra contribuciones de los tres integrantes en commits (`Thomyy`, `Scraax`, `Santiago-GH`), con tareas distribuidas por capa.

---

## 1. Introducción

### 1.1 Propósito
Este documento especifica los requisitos funcionales y no funcionales del sistema **BG Aquarium**, una aplicación web tipo SPA (Single Page Application) que migra y moderniza el sitio estático original (HTML + CSS + JavaScript vanilla) hacia **React** en el frontend y **Spring Boot** con microservicios en el backend.

Sirve como contrato de referencia para el desarrollo, las pruebas unitarias y la evaluación del proyecto.

### 1.2 Objetivos

**Objetivo general**
Diseñar e implementar una tienda online *fullstack* que permita a los usuarios explorar el catálogo de productos acuáticos, gestionar un carrito de compras y realizar pedidos, con autenticación segura por roles y comunicación REST entre frontend y backend.

**Objetivos específicos**
1. Migrar el sitio HTML/CSS/JavaScript original a una SPA en **React**, con diseño responsivo basado en **Bootstrap 5**.
2. Desarrollar un backend en **Spring Boot** con base de datos **MySQL** y una API REST **versionada (`/api/v1`)** documentada con **Swagger**.
3. Implementar **autenticación y autorización** con tokens **JWT**, hashing **BCrypt** y restricción de acceso según el rol del usuario.
4. Desarrollar una suite de **pruebas unitarias con Jasmine y Karma** que verifique lógica, comportamiento y DOM, acompañada de un informe de cobertura.
5. Documentar el sistema completo: **ERS**, **documentación de APIs**, **documento de integración** y **manual de usuario**.

### 1.3 Alcance
El sistema permite a los visitantes explorar un catálogo de productos acuáticos (peces, plantas, accesorios y decoración), gestionar un carrito de compras, registrarse/iniciar sesión y realizar pedidos. Los usuarios autenticados acceden a su historial; el usuario con rol administrador accede al panel de todos los pedidos.

**Dentro del alcance:**
- Catálogo, búsqueda y detalle de productos con variantes.
- Carrito con persistencia y descuento por pareja.
- Autenticación y roles en el cliente, con sesión persistente.
- Pedidos (checkout), historial de usuario y panel de administración.
- Diseño responsivo con Bootstrap.
- Backend en microservicios con base de datos relacional y API REST documentada.

**Fuera del alcance:**
- Pasarela de pago real (el checkout genera el pedido en estado `pendiente`).
- Notificaciones por correo o envío real de productos.

### 1.4 Definiciones y abreviaturas
| Término | Significado |
| --- | --- |
| SPA | Single Page Application |
| Variante | Presentación concreta de un producto (ej. color), con su propio stock y precio |
| Pareja | Compra conjunta de una variante macho + una hembra del mismo producto |
| Rol | Perfil de permisos del usuario: `ADMIN` o `USUARIO` |
| JWT | JSON Web Token — token firmado (HS256) usado para autenticar peticiones |
| BCrypt | Algoritmo de hash de contraseñas con sal |
| Web Storage | `localStorage` / `sessionStorage` del navegador |
| ERS | Especificación de Requisitos del Software |

---

## 2. Descripción general

### 2.1 Perspectiva del producto
SPA cuya capa de datos consume tres microservicios backend (**auth-service**, **catalog-service** y **order-service**), cada uno con su propia base de datos MySQL. La lógica de negocio de precios, descuento, stock y roles la ejecuta el backend; el navegador mantiene solo la sesión JWT y el carrito transitorio de invitado.

### 2.2 Funciones principales
1. Navegación entre Home, Shop, Carrito, Cuenta/Admin y Login.
2. Búsqueda de productos por texto.
3. Visualización de ficha de producto con selección de variante, género y cantidad.
4. Carrito con control de cantidades y descuento por pareja.
5. Registro/login con validaciones y roles.
6. Checkout con validación y reserva de stock, y generación de pedido.
7. Historial de pedidos (usuario) y vista global con cambio de estado (admin).
8. Rutas protegidas según autenticación y rol.

### 2.3 Usuarios y características
| Actor | Descripción | Necesidades |
| --- | --- | --- |
| **Visitante** | Usuario no autenticado | Explorar catálogo, buscar, usar carrito |
| **Cliente** | Usuario autenticado con rol `USUARIO` | Comprar y ver su historial |
| **Vendedor** | Rol previsto en el enunciado | Ver productos, detalle y listado de órdenes |
| **Administrador** | Usuario autenticado con rol `ADMIN` | Ver todos los pedidos y administrar el sistema |

> **Limitación conocida:** la implementación actual del backend define los roles `ADMIN` y `USUARIO` (más un token `SERVICIO` para comunicación entre servicios). El rol **`VENDEDOR`** está previsto en el enunciado pero **no está implementado** en el código; el diagrama de casos de uso (Figura 1) representa el modelo de roles requerido por la especificación. Ver §12.

### 2.4 Restricciones
- Solo JavaScript (sin TypeScript), según lineamientos de la asignatura.
- Navegadores modernos (Chrome/Firefox/Edge).
- Comunicación entre microservicios mediante red interna de EC2 con clave compartida (`X-Internal-Token`).
- Sin pasarela de pago real.

---

## 3. Requisitos funcionales

| ID | Requisito | Prioridad |
| --- | --- | --- |
| **RF-01** | El sistema debe mostrar una página de inicio con hero, categorías, ventajas, sección "Nosotros" y testimonios. | Alta |
| **RF-02** | El sistema debe ofrecer un catálogo con al menos 20 productos agrupados en 5 categorías. | Alta |
| **RF-03** | El usuario debe poder buscar productos por texto; el resultado se refleja en la URL (`/shop?q=...`). | Alta |
| **RF-04** | El usuario debe poder navegar el catálogo por categorías (sidebar con scroll-spy). | Media |
| **RF-05** | Al seleccionar un producto debe abrirse un modal con especificaciones, variantes, género y cantidad. | Alta |
| **RF-06** | El modal debe permitir seleccionar variante y género (Macho/Hembra/Pareja) y ajustar la cantidad dentro del stock disponible. | Alta |
| **RF-07** | El sistema debe permitir añadir productos al carrito, agrupando por nombre y sumando cantidades. | Alta |
| **RF-08** | El carrito debe mostrar subtotal, descuento y total; el drawer debe abrirse al añadir un producto. | Alta |
| **RF-09** | El usuario debe poder aumentar/disminuir cantidades; al llegar a 0 el ítem se elimina. | Alta |
| **RF-10** | El sistema debe registrar usuarios con validación de campos (campos obligatorios, email válido, contraseña ≥ 8 caracteres, email no duplicado). | Alta |
| **RF-11** | El primer usuario registrado debe recibir rol `ADMIN`; los siguientes, `USUARIO`. | Alta |
| **RF-12** | El sistema debe permitir iniciar y cerrar sesión; el token se revoca en el servidor al salir. | Alta |
| **RF-13** | El usuario debe poder confirmar la compra generando un pedido con sus datos de envío. | Alta |
| **RF-14** | El checkout debe reservar el stock por variante de forma atómica antes de confirmar. | Alta |
| **RF-15** | El usuario debe ver su historial de pedidos en `/cuenta`. | Media |
| **RF-16** | El administrador debe ver todos los pedidos y cambiar su estado en `/admin`. | Media |
| **RF-17** | Las rutas `/cuenta` y `/admin` deben estar protegidas por autenticación y rol. | Alta |
| **RF-18** | El título del documento (`document.title`) debe actualizarse según la ruta. | Baja |
| **RF-19** | La sesión (`{ token, user }`) persiste en `localStorage`; el carrito de invitado es transitorio en `sessionStorage` y se migra al order-service al login. Catálogo, stock, pedidos y usuarios viven en los microservicios. | Media |
| **RF-20** | La API debe exponer su documentación en Swagger (`/swagger-ui.html`) y en formato OpenAPI (`/v3/api-docs`). | Alta |
| **RF-21** | Todas las rutas de la API deben ir versionadas bajo el prefijo `/api/v1`. | Alta |

---

## 4. Requisitos no funcionales

| ID | Categoría | Requisito |
| --- | --- | --- |
| **RNF-01** | Arquitectura | Código organizado en capas: `components`, `contexts`, `pages`, `router`, `layouts`, `utils`, `api`, `config`. |
| **RNF-02** | Framework | Uso de un framework moderno de JavaScript (React) con componentes y hooks. |
| **RNF-03** | Gestión de estado | Estado compartido mediante Context API con hooks personalizados (`useAuth`, `useCart`, `useOrders`). |
| **RNF-04** | Responsividad | Interfaz adaptable a móvil, tablet y escritorio usando el sistema de grid de **Bootstrap 5** (`container`, `row`, `col-*`, breakpoints `sm/md/lg`). |
| **RNF-05** | Testing | Al menos 10 pruebas unitarias estructuradas con **Jasmine** ejecutadas en **Karma**, que verifiquen lógica, comportamientos y DOM. |
| **RNF-06** | Cobertura | Generación de un informe de cobertura de pruebas. |
| **RNF-07** | Mocks | Uso de mocks/spies para aislar dependencias (Web Storage, `fetch`, callbacks). |
| **RNF-08** | Calidad | Lint sin errores (`oxlint`), build de producción exitoso (`vite build`). |
| **RNF-09** | Usabilidad | Navegación intuitiva, feedback visual (badge del carrito, estados agotado/seleccionado). |
| **RNF-10** | Mantenibilidad | Documentación (README, ERS, informe de cobertura, APIs, integración, manual) y CSS modular por componente. |
| **RNF-11** | Seguridad | Contraseñas con BCrypt, tokens JWT firmados (HS256) con expiración de 24 h y revocación en servidor. |
| **RNF-12** | Rendimiento | Respuestas de API sin operaciones bloqueantes innecesarias; pool de conexiones HikariCP configurado. |

---

## 5. Casos de uso principales

### CU-01 — Registrar usuario
- **Actor:** Visitante
- **Flujo:** Ingresa nombre, email y contraseña → el sistema valida → llama a `POST /api/v1/auth/register` → el backend hashea la contraseña con BCrypt → asigna rol (`ADMIN` si es el primero) → devuelve JWT → la SPA guarda la sesión en `localStorage`.
- **Excepciones:** campos vacíos, email inválido, contraseña corta (`< 8`), email duplicado (**409**).

### CU-02 — Iniciar sesión
- **Actor:** Usuario registrado
- **Flujo:** Ingresa credenciales → `POST /api/v1/auth/login` → el backend valida contra `password_hash` → devuelve JWT + usuario → la SPA persiste la sesión y redirige según rol (`/admin` o `/cuenta`).
- **Excepciones:** credenciales incorrectas (**401**, respuesta genérica).

### CU-03 — Buscar y añadir producto al carrito
- **Actor:** Visitante/Usuario
- **Flujo:** Escribe en el buscador → navega a `/shop?q=...` → abre el modal → elige variante/género/cantidad → añade → se abre el drawer.
- **Reglas:** no se puede superar el stock disponible; el precio lo autoriza `catalog-service`.

### CU-04 — Realizar pedido (checkout)
- **Actor:** Usuario autenticado
- **Flujo:** Va a `/carrito` → completa datos de envío → `POST /api/v1/orders/quote` calcula totales → `POST /api/v1/orders/checkout` reserva el stock en `catalog-service`, crea la orden con `number` y `tracking`, vacía el carrito → se muestra el modal de compra exitosa.
- **Excepciones:** stock insuficiente (**409** con detalle por variante), sesión no iniciada (**401**), catálogo caído (**503**).

### CU-05 — Consultar pedidos
- **Actor:** Cliente (los suyos) / Administrador (todos)
- **Flujo:** Entra a `/cuenta` o `/admin` → `GET /api/v1/orders/mine` o `GET /api/v1/admin/orders/list` → ve las tarjetas de pedido (`OrderCard`) con su estado y puede consultar el seguimiento.

**Figura 1**
Diagrama de casos de uso del sistema BG Aquarium

![Diagrama de casos de uso con los actores Cliente, Vendedor y Administrador y los 12 casos de uso del sistema](docs/img/ers/fig1-casos-de-uso.png)

Nota: El diagrama refleja el modelo de roles definido en el enunciado (Cliente, Vendedor y Administrador). La implementación actual contempla los roles ADMIN y USUARIO; el rol VENDEDOR queda pendiente de incorporación.

---

## 6. Modelo de datos

El sistema opera con **tres bases de datos independientes** (patrón *database-per-service*), sin claves foráneas entre ellas: las referencias cruzadas (`user_id`, `variant_id`) son **lógicas** y se resuelven consultando el microservicio correspondiente.

| Base de datos | Microservicio | Tablas | Origen de datos |
| --- | --- | --- | --- |
| `db_auth` | auth-service | `users`, `tokenauth` | Usuarios, roles y revocación de tokens |
| `db_catalog` | catalog-service | `category`, `product`, `variant`, `stock_reserve_keys` | Catálogo y stock por variante |
| `db_orders` | order-service | `carts`, `cart_items`, `orders`, `order_items`, `order_status_history`, `order_sequences` | Carritos, pedidos e historial de estados |

### Entidades expuestas por la API

| Entidad | Endpoint de origen | Estructura (resumen) |
| --- | --- | --- |
| Usuario | `GET /api/v1/users/me` | `{ id, nombre, email, rol }` (rol `ADMIN`/`USUARIO`) |
| Sesión | `localStorage` (`sesionActiva`) | `{ token, user }` (JWT HS256 de 24 h, revocable en servidor) |
| Pedido | `GET /api/v1/orders/mine` | `OrderResponse`: `{ number, tracking, status, date, emailUsuario, nombreCliente, direccion, telefono, items[], subtotal, discount, total }` |
| Carrito | `GET /api/v1/cart/current` | `CartResponse`: `{ items[{ id, name, variantId, variantLabel, price, qty, img, subtotal }], itemsCount, subtotal, discount, total }` |
| Carrito de invitado | `sessionStorage` (`bg_cart`, transitorio) | `[{ name, price, img, variantId, qty }]` — se migra al order-service al login |
| Catálogo/stock | `GET /api/v1/products/list` | `ProductResponse`: `{ id, name, categoryId, img, desc, price, soldOut, variants[{ id, label, price, img, stock }] }` |
| Categoría | `GET /api/v1/categories/list` | `CategoryResponse`: `{ id, title }` |
| Seguimiento | `GET /api/v1/orders/{id}/tracking` | `TrackingResponse`: `{ number, tracking, status, history[{ status, changedAt, changedBy }] }` |

**Figura 2**
Diagrama entidad-relación consolidado de las tres bases de datos

![Diagrama entidad-relación con las tablas users, tokenauth, category, product, variant, stock_reserve_keys, carts, cart_items, orders, order_items, order_status_history y order_status_history](docs/img/ers/fig2-er.png)

Nota: Las relaciones con línea punteada entre bases de datos no existen como clave foránea; user_id y variant_id son referencias lógicas resueltas mediante llamadas REST al microservicio propietario.

---

## 7. Arquitectura del sistema

```
src/
├── main.jsx              # Punto de entrada (StrictMode + Bootstrap CSS + index.css)
├── App.jsx               # Providers (Auth/Cart/Orders) + BrowserRouter
├── config.js             # URLs de los 3 microservicios (VITE_* con fallback)
├── api/                  # Capa HTTP: http.js (cliente + ApiError + 401 global),
│                         # authApi, catalogApi, cartApi, ordersApi
├── router/
│   ├── AppRouter.jsx     # Rutas + RouteTitle (document.title)
│   └── ProtectedRoute.jsx# Guarda por autenticación y rol
├── layouts/MainLayout.jsx# NavBar + Outlet + Footer + CartDrawer
├── pages/                # Home, Shop, Cart, Login, Account, Admin
├── components/           # navBar, footer, productCard, productModal,
│                         # categorySidebar, cartDrawer, orderCard
├── contexts/             # AuthContext, CartContext, OrdersContext
└── utils/                # pricing.js, stock.js, jwt.js (lógica pura testeable)
```

**Decisiones de diseño clave:**
- La lógica de negocio vive en los microservicios; en el front quedan **funciones puras** (`utils/`) solo para presentación y cálculo local de fallback (carrito de invitado).
- El estado global vive en **Context API** con hooks que lanzan error si se usan fuera del provider (encapsulamiento).
- Los contexts consumen la capa `api/` (fetch + `ApiError`); la sesión se hidrata desde `localStorage` y un 401 global la cierra.
- El frontend no conoce las credenciales de base de datos: solo consume las tres API REST.

**Figura 3**
Diagrama de clases de la capa frontend (React)

![Diagrama de clases que muestra MainLayout, AppRouter, ProtectedRoute, NavBar, ProductCard, ProductModal, CartDrawer, OrderCard, AuthContext, CartContext, OrdersContext, HttpCapa, Pricing y Stock con sus relaciones](docs/img/ers/fig3-clases.png)

Nota: Las clases representan los componentes React y los contextos del frontend, junto con la capa de acceso HTTP compartida y las utilidades puras de precios y stock.

**Figura 4**
Diagrama de secuencia del flujo de compra

![Diagrama de secuencia del flujo de compra entre el cliente, el frontend, order-service, catalog-service y auth-service, con los casos de éxito y de stock insuficiente](docs/img/ers/fig4-secuencia-compra.png)

Nota: El checkout ejecuta una reserva atómica de stock en catalog-service antes de crear el pedido; si la reserva falla se responde 409 y no se genera ninguna orden.

---

## 8. Reglas de negocio

| ID | Regla |
| --- | --- |
| **RN-01** | Descuento **-10% por pareja**: si el carrito contiene una variante "Macho" y una "Hembra" del mismo producto base, se aplica 10% de descuento sobre el par. Lo calcula el `PricingService` del order-service (mismo algoritmo que `utils/pricing.js → computePricing`, usado como fallback local para el carrito de invitado). |
| **RN-02** | El stock es por **variante**; nunca puede ser negativo. Lo valida y reserva catalog-service de forma atómica e idempotente (clave `reserveKey`): si no alcanza, responde **409** sin descontar nada. |
| **RN-03** | Al comprar género "Pareja" se descuentan 2 unidades de stock por cada pareja (el modal agrega dos ítems: Macho + Hembra). |
| **RN-04** | El **primer** usuario registrado es `ADMIN`; el resto `USUARIO`. |
| **RN-05** | Los precios se formatean en CLP (`es-CL`). |
| **RN-06** | El registro exige email válido y contraseña de al menos 8 caracteres, almacenada con BCrypt. |
| **RN-07** | Los pedidos siguen una máquina de estados: `pendiente → pagado → enviado → entregado`; `pendiente/pagado` pueden pasar a `cancelado`. Transiciones inválidas responden **409**. |
| **RN-08** | El logout revoca el token en la tabla `tokenauth`: un token revocado deja de ser válido aunque aún no haya expirado. |

---

## 9. Interfaz y responsividad (Bootstrap)

- Se importa `bootstrap/dist/css/bootstrap.min.css` en `src/main.jsx`.
- La **página de inicio** usa el grid responsivo de Bootstrap:
  - `container` para el ancho de contenido.
  - `row row-cols-1 row-cols-sm-2 row-cols-lg-4` para las categorías (1→2→4 columnas según breakpoint).
  - `row row-cols-1 row-cols-md-2 row-cols-lg-4` para las ventajas.
  - `row row-cols-1 row-cols-md-3` para los testimonios.
  - `row row-cols-3` para las estadísticas.
  - Utilidades `g-4`, `h-100`, `d-block` para espaciado y alturas uniformes.
- La página de **Login** usa `form-control` de Bootstrap en sus campos.
- El resto de las vistas combina CSS propio por componente con media queries.

---

## 10. Verificación

| Requisito | Cómo se verifica |
| --- | --- |
| RF-03, RF-06, RF-08, RF-09, RF-10, RF-11, RF-12, RN-01 | Pruebas unitarias con Jasmine/Karma (ver `INFORME-COBERTURA.md`) |
| RNF-05, RNF-06, RNF-07 | Suite de **132 pruebas en 21 archivos** + informe de cobertura (87,44% statements) + mocks |
| RNF-08 | `npm run lint`, `npm run build` |
| RF-17 | `ProtectedRoute` + prueba manual de roles |
| RF-20, RF-21 | Swagger disponible en `/swagger-ui.html` y rutas bajo `/api/v1` (ver `DOCUMENTACION-APIS.md`) |
| Integración REST | Pruebas E2E con Playwright (5 specs / 20 tests) y prueba de comunicación documentada en `INTEGRACION.md` |

---

## 11. Cronograma

> Fechas obtenidas del historial de commits del repositorio (`git log --date=short`).

| Etapa | Periodo | Contenido | Responsables |
| --- | --- | --- | --- |
| **1. Fundación** | 09 – 17 oct 2026 | Proyecto base, estructura de carpetas, providers/router/layout, páginas, componentes, contextos, utilidades y catálogo de productos. | Thomas, Simon, Santiago |
| **2. Calidad** | 18 – 19 oct 2026 | Configuración de Jasmine + Karma, suite de pruebas unitarias, cobertura V8, migración a grid Bootstrap, modal de carrito y **ERS v1.0**. | Thomas |
| **3. Integración backend** | 23 nov 2026 | Conexión de `AuthContext` con auth-service (API, JWT y persistencia de sesión), adaptación de las suites al flujo API. | Thomas |
| **4. Documentación ET** | dic 2026 | Actualización del informe de cobertura, **ERS v2.0**, documentación de APIs, documento de integración y manual de usuario. | Equipo completo |

---

## 12. Historial de versiones

| Versión | Fecha | Autor | Cambios |
| --- | --- | --- | --- |
| **1.0** | 19-10-2026 | Thomas Martinez | Versión inicial del ERS para Evaluación Parcial N° 2. Enfoque en el frontend con persistencia local (`localStorage`/`sessionStorage`) y archivo de datos en JavaScript. |
| **1.1** | 23-11-2026 | Thomas Martinez | Integración con auth-service: autenticación por JWT, capa `src/api/` y sesión persistente. |
| **2.0** | 09-12-2026 | Equipo | Versión para Evaluación Final Transversal: secciones de **equipo**, **objetivos**, **herramientas**, **cronograma** e **historial de versiones**; modelo de datos actualizado a **tres microservicios con MySQL**; reglas RN-07 y RN-08; requisitos RF-20 y RF-21; **4 diagramas UML** (casos de uso, ER, clases y secuencia); cifras de testing corregidas a 132 pruebas / 87,44%. |

---

## 13. Herramientas

| Categoría | Herramienta | Uso en el proyecto |
| --- | --- | --- |
| Frontend | **React 19** + **Vite 8** | SPA, componentes y sistema de build |
| Frontend | **React Router v7** | Navegación y rutas protegidas |
| Frontend | **Bootstrap 5** | Grid responsivo y utilidades de interfaz |
| Backend | **Spring Boot** (Java 21) | Los tres microservicios (auth, catalog, order) |
| Backend | **Spring Security** | Autenticación JWT y autorización por roles |
| Base de datos | **MySQL 8** | Tres bases de datos independientes (`db_auth`, `db_catalog`, `db_orders`) |
| API | **springdoc-openapi** | Documentación Swagger en `/swagger-ui.html` y `/v3/api-docs` |
| Testing | **Jasmine** + **Karma** | 132 pruebas unitarias en navegador real |
| Testing | **Playwright** | 5 specs E2E (20 tests) |
| Testing | **Vitest** + V8 | Informe de cobertura de código |
| Calidad | **oxlint** | Análisis estático del código |
| Infraestructura | **AWS EC2** | 3 instancias para microservicios y 1 para MySQL |
| Infraestructura | **Docker** | `Dockerfile` por servicio y `docker-compose` con las 3 bases de datos |
| Control de versiones | **GitHub** | Repositorio de frontend y 3 repositorios de backend |

---

## 14. Glosario
- **SPA:** aplicación de una sola página que carga una vez y navega sin recargar.
- **Hook:** función de React (`useState`, `useEffect`, hooks personalizados) para gestionar estado y ciclo de vida.
- **Context:** mecanismo de React para compartir estado sin pasar props manualmente.
- **Mock/Spy:** objeto simulado que sustituye a una dependencia real para aislar la prueba.
- **Microservicio:** servicio backend autónomo con su propia base de datos y API.
- **Idempotencia:** propiedad de una operación que produce el mismo resultado aunque se ejecute varias veces (clave `reserveKey`).

---

_Documento ERS v2.0 — entregable oficial de la Evaluación Final Transversal (DSY1104)._
