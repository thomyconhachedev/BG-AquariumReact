# ERS — Especificación de Requisitos del Software
## Proyecto: BG Aquarium (SPA React)

| Campo | Valor |
| --- | --- |
| **Nombre del sistema** | BG Aquarium — Tienda de acuarística (Single Page Application) |
| **Versión del documento** | 1.0 (final) |
| **Fecha** | Octubre 2026 |
| **Asignatura** | Desarrollo Fullstack II (DSY1104) — Evaluación Parcial N° 2 |
| **Stack** | React 19 + Vite 8 + React Router v7 + Bootstrap 5 |
| **Repositorio** | https://github.com/thomyconhachedev/BG-AquariumReact |

---

## 1. Introducción

### 1.1 Propósito
Este documento especifica los requisitos funcionales y no funcionales del sistema **BG Aquarium**, una aplicación web tipo SPA (Single Page Application) que migra y moderniza el sitio estático original (HTML + CSS + JavaScript vanilla) hacia **React**.

Sirve como contrato de referencia para el desarrollo, las pruebas unitarias y la evaluación del proyecto.

### 1.2 Alcance
El sistema permite a los visitantes explorar un catálogo de productos acuáticos (peces, plantas, accesorios y decoración), gestionar un carrito de compras, registrarse/iniciar sesión y realizar pedidos. Los usuarios autenticados acceden a su historial; el usuario con rol administrador accede al panel de todos los pedidos.

**Dentro del alcance:**
- Catálogo, búsqueda y detalle de productos con variantes.
- Carrito con persistencia y descuento por pareja.
- Autenticación y roles (admin / usuario) en el cliente.
- Pedidos (checkout), historial de usuario y panel de administración.
- Diseño responsivo con Bootstrap.

**Fuera del alcance:**
- Backend/API real, base de datos o pasarela de pago (la persistencia es del lado del cliente vía Web Storage).
- Hashing de contraseñas (se almacenan en texto plano por requisito académico).
- Notificaciones por correo o envío real de productos.

### 1.3 Definiciones y abreviaturas
| Término | Significado |
| --- | --- |
| SPA | Single Page Application |
| Variante | Presentación concreta de un producto (ej. color), con su propio stock y precio |
| Pareja | Compra conjunta de una variante macho + una hembra del mismo producto |
| Rol | Perfil de permisos: `admin` o `usuario` |
| Web Storage | `localStorage` / `sessionStorage` del navegador |

---

## 2. Descripción general

### 2.1 Perspectiva del producto
Aplicación cliente pura (frontend). Toda la lógica de negocio (precios, descuentos, stock, roles) se ejecuta en el navegador y se persiste en Web Storage, replicando el comportamiento del sitio original.

### 2.2 Funciones principales
1. Navegación entre Home, Shop, Carrito, Cuenta/Admin y Login.
2. Búsqueda de productos por texto.
3. Visualización de ficha de producto con selección de variante, género y cantidad.
4. Carrito con control de cantidades y descuento por pareja.
5. Registro/login con validaciones y roles.
6. Checkout con validación de stock y generación de pedido.
7. Historial de pedidos (usuario) y vista global (admin).
8. Rutas protegidas según autenticación y rol.

### 2.3 Usuarios y características
| Actor | Descripción | Necesidades |
| --- | --- | --- |
| **Visitante** | Usuario no autenticado | Explorar catálogo, buscar, usar carrito |
| **Usuario** | Autenticado con rol `usuario` | Comprar y ver su historial |
| **Administrador** | Autenticado con rol `admin` | Ver todos los pedidos del sistema |

### 2.4 Restricciones
- Solo JavaScript (sin TypeScript), según lineamientos de la asignatura.
- Persistencia únicamente en el cliente (sin servidor).
- Debe funcionar en navegadores modernos (Chrome/Firefox/Edge).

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
| **RF-11** | El primer usuario registrado debe recibir rol `admin`; los siguientes, `usuario`. | Alta |
| **RF-12** | El sistema debe permitir iniciar y cerrar sesión. | Alta |
| **RF-13** | El usuario debe poder confirmar la compra generando un pedido con sus datos de envío. | Alta |
| **RF-14** | El checkout debe validar el stock por variante antes de confirmar. | Alta |
| **RF-15** | El usuario debe ver su historial de pedidos en `/cuenta`. | Media |
| **RF-16** | El administrador debe ver todos los pedidos en `/admin`. | Media |
| **RF-17** | Las rutas `/cuenta` y `/admin` deben estar protegidas por autenticación y rol. | Alta |
| **RF-18** | El título del documento (`document.title`) debe actualizarse según la ruta. | Baja |
| **RF-19** | El carrito y el stock deben persistir durante la sesión (`sessionStorage`); usuarios, sesión y pedidos en `localStorage`. | Media |

---

## 4. Requisitos no funcionales

| ID | Categoría | Requisito |
| --- | --- | --- |
| **RNF-01** | Arquitectura | Código organizado en capas: `components`, `contexts`, `pages`, `router`, `layouts`, `utils`, `data`. |
| **RNF-02** | Framework | Uso de un framework moderno de JavaScript (React) con componentes y hooks. |
| **RNF-03** | Gestión de estado | Estado compartido mediante Context API con hooks personalizados (`useAuth`, `useCart`, `useStock`, `useOrders`). |
| **RNF-04** | Responsividad | Interfaz adaptable a móvil, tablet y escritorio usando el sistema de grid de **Bootstrap 5** (`container`, `row`, `col-*`, breakpoints `sm/md/lg`). |
| **RNF-05** | Testing | Al menos 10 pruebas unitarias estructuradas con **Jasmine** ejecutadas en **Karma**, que verifiquen lógica, comportamientos y DOM. |
| **RNF-06** | Cobertura | Generación de un informe de cobertura de pruebas. |
| **RNF-07** | Mocks | Uso de mocks/spies para aislar dependencias (Web Storage, callbacks). |
| **RNF-08** | Calidad | Lint sin errores (`oxlint`), build de producción exitoso (`vite build`). |
| **RNF-09** | Usabilidad | Navegación intuitiva, feedback visual (badge del carrito, estados agotado/seleccionado). |
| **RNF-10** | Mantenibilidad | Documentación (README, DOCUMENTACION, ERS) y CSS modular por componente. |

---

## 5. Casos de uso principales

### CU-01 — Registrar usuario
- **Actor:** Visitante
- **Flujo:** Ingresa nombre, email y contraseña → el sistema valida → guarda en `localStorage` → asigna rol (`admin` si es el primero).
- **Excepciones:** campos vacíos, email inválido, contraseña corta, email duplicado.

### CU-02 — Iniciar sesión
- **Actor:** Usuario registrado
- **Flujo:** Ingresa credenciales → el sistema valida contra `usuarios` → crea sesión en `localStorage` → redirige según rol (`/admin` o `/cuenta`).
- **Excepciones:** credenciales incorrectas.

### CU-03 — Buscar y añadir producto al carrito
- **Actor:** Visitante/Usuario
- **Flujo:** Escribe en el buscador → navega a `/shop?q=...` → abre el modal → elige variante/género/cantidad → añade → se abre el drawer.
- **Reglas:** no se puede superar el stock disponible.

### CU-04 — Realizar pedido (checkout)
- **Actor:** Usuario autenticado
- **Flujo:** Va a `/carrito` → completa datos de envío → valida stock → confirma → se genera el pedido y se descuenta el stock.
- **Excepciones:** stock insuficiente (se lista por variante), sesión no iniciada.

### CU-05 — Consultar pedidos
- **Actor:** Usuario (los suyos) / Administrador (todos)
- **Flujo:** Entra a `/cuenta` o `/admin` → ve las tarjetas de pedido (`OrderCard`) con su estado.

---

## 6. Modelo de datos (cliente)

| Entidad | Storage | Estructura (resumen) |
| --- | --- | --- |
| Usuario | `localStorage` (`usuarios`) | `{ nombre, email, password, rol }` |
| Sesión | `localStorage` (`sesionActiva`) | `{ nombre, email, rol }` |
| Pedido | `localStorage` (`bg_orders`) | `{ number, date, emailUsuario, direccion, telefono, items[], total, discount, status, tracking }` |
| Carrito | `sessionStorage` (`bg_cart`) | `[{ name, price, img, variantId, qty }]` |
| Stock | `sessionStorage` (`bg_stock`) | `{ [variantId]: cantidad }` |

---

## 7. Arquitectura del sistema

```
src/
├── main.jsx              # Punto de entrada (StrictMode + Bootstrap CSS + index.css)
├── App.jsx               # Providers (Auth/Cart/Stock/Orders) + BrowserRouter
├── router/
│   ├── AppRouter.jsx     # Rutas + RouteTitle (document.title)
│   └── ProtectedRoute.jsx# Guarda por autenticación y rol
├── layouts/MainLayout.jsx# NavBar + Outlet + Footer + CartDrawer
├── pages/                # Home, Shop, Cart, Login, Account, Admin
├── components/           # navBar, footer, productCard, productModal,
│                         # categorySidebar, cartDrawer, orderCard
├── contexts/             # AuthContext, CartContext, StockContext, OrdersContext
├── utils/                # pricing.js, stock.js (lógica pura testeable)
└── data/products.js      # Catálogo (20 productos, variantes, categorías)
```

**Decisiones de diseño clave:**
- La lógica de negocio se extrae a **funciones puras** (`utils/`) para poder testearla sin renderizar UI.
- El estado global vive en **Context API** con hooks que lanzan error si se usan fuera del provider (encapsulamiento).
- Los contexts hidratan su estado desde Web Storage en un `useEffect` y lo persisten en otro.

---

## 8. Reglas de negocio

| ID | Regla |
| --- | --- |
| **RN-01** | Descuento **-10% por pareja**: si el carrito contiene una variante "Macho" y una "Hembra" del mismo producto base, se aplica 10% de descuento sobre el par. Calculado en `utils/pricing.js → computePricing`. |
| **RN-02** | El stock es por **variante**; nunca puede ser negativo (`decrementStock` se limita a 0). |
| **RN-03** | Al comprar género "Pareja" se descuentan 2 unidades de stock por cada pareja. |
| **RN-04** | El **primer** usuario registrado es `admin`; el resto `usuario`. |
| **RN-05** | Los precios se formatean en CLP (`es-CL`). |
| **RN-06** | El registro exige email válido y contraseña de al menos 8 caracteres. |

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
| RNF-05, RNF-06, RNF-07 | Suite de 54 pruebas + informe de cobertura + mocks |
| RNF-08 | `npm run lint`, `npm run build` |
| RF-17 | `ProtectedRoute` + prueba manual de roles |

---

## 11. Glosario
- **SPA:** aplicación de una sola página que carga una vez y navega sin recargar.
- **Hook:** función de React (`useState`, `useEffect`, hooks personalizados) para gestionar estado y ciclo de vida.
- **Context:** mecanismo de React para compartir estado sin pasar props manualmente.
- **Mock/Spy:** objeto simulado que sustituye a una dependencia real para aislar la prueba.

---

_Documento ERS v1.0 — generado como entregable oficial de la Evaluación Parcial N° 2._
