# BG Aquarium

Migración a **React + Vite** del sitio estático BG Aquarium (HTML + CSS + JS vanilla). Replica la misma funcionalidad: catálogo, carrito, login/registro, roles, historial de compras, panel admin, stock por variante y descuento por pareja.

## Stack

- React 19 + Vite 8 (JavaScript, sin TypeScript)
- `react-router-dom` v7
- Bootstrap 5 + `react-bootstrap`
- CSS puro global: un `.css` por componente/página, importado desde su `.jsx`
- Lint: `oxlint`

## Requisitos

- Node.js 20+ y npm

## Scripts

```bash
npm install      # instalar dependencias
npm run dev      # servidor de desarrollo (Vite, HMR)
npm run build    # build de producción → dist/
npm run preview  # previsualizar el build de producción
npm run lint     # análisis estático (oxlint)
```

## Estructura

```
public/
  assets/            # 36 imágenes del catálogo (servidas como /assets/...)
  favicon.svg
src/
  components/        # navBar, footer, productCard, productModal,
                     # categorySidebar, cartDrawer, orderCard
  contexts/          # AuthContext, CartContext, StockContext, OrdersContext
  layouts/           # MainLayout (navbar + outlet + footer + drawer)
  pages/             # Home, Shop, Cart, Account, Admin, Login
  router/            # AppRouter, ProtectedRoute
  data/              # products.js (20 productos + variantes + CATEGORIES)
  utils/             # pricing.js (formatPrice, computePricing), stock.js
  styles/            # main.css (CSS original, NO importado)
  index.css          # estilos globales base
```

## Persistencia (mismas claves que el original)

| Clave           | Storage        | Contenido                     |
| --------------- | -------------- | ----------------------------- |
| `usuarios`      | localStorage   | Lista de usuarios registrados |
| `sesionActiva`  | localStorage   | Usuario con sesión activa     |
| `bg_orders`     | localStorage   | Pedidos realizados            |
| `bg_cart`       | sessionStorage | Carrito actual                |
| `bg_stock`      | sessionStorage | Stock por variante            |

## Reglas de negocio

- El **primer** usuario registrado obtiene rol `admin`; el resto `usuario`.
- `/cuenta` requiere rol `usuario`; `/admin` requiere rol `admin` (ver `ProtectedRoute`).
- Descuento **-10% por pareja** (macho + hembra del mismo producto): lo calcula `computePricing` en `src/utils/pricing.js`.
- Stock por variante: se valida al carrito y se descuenta al confirmar la compra.
- Precios en CLP (`formatPrice` usa `es-CL`).

## Notas de fidelidad respecto al original

- Imagen corregida: se usa `variante_telescopio_negro.jpg` (el original referenciaba por error `..._negra.jpg`).
- `src/styles/main.css` está copiado pero **no importado**; cada componente usa su propio CSS.
- El `body { overflow: hidden }` del login original se omitió para no romper el scroll del resto de la SPA (se conserva `translateY(-40px)` de la tarjeta).
- La página Admin muestra la dirección `"Valparaíso, Chile"`, igual que el render original tras `guard.js`.
- El buscador del navbar es funcional (navega a `/shop?q=...`); en el original el formulario no tenía lógica.
