# Pruebas E2E — BG-AquariumReact (Playwright)

Pruebas end-to-end con navegador real (Chromium) contra la web completa:
React + auth-service (y los datos locales de tienda/carrito).

## Arquitectura de la prueba

```
┌───────────────┐      VITE_API_URL        ┌──────────────────┐
│  Web (Vite)   │ ────────────────────────► │  auth-service    │
│  localhost:5173                          │  (EC2 o local)   │
└───────────────┘                          └──────────────────┘
        ▲                                          ▲
        │  Playwright (Chromium headless)          │
        └── e2e/*.spec.js ─────────────────────────┘
              (UI + llamadas API de apoyo)
```

## Requisitos

1. **auth-service desplegado** (EC2 o local) con la BD `db_auth` accesible.
2. La **web corre en local**: Playwright la levanta sola (`npm run dev`) o
   reutiliza la que ya tengas corriendo.
3. Node.js + `npm install` ejecutado en este repo.
4. Navegador de Playwright: `npx playwright install chromium` (una sola vez).

## Configuración del backend (EC2)

La web necesita saber dónde está auth-service. Crea un `.env.local` en la raíz
del repo (no se sube a git):

```
VITE_API_URL=http://<IP-o-DNS-de-EC2>:8081/api/v1
```

Las pruebas E2E usan la misma URL (si prefieres otra para los tests, exporta
`E2E_API_URL` con prioridad sobre `VITE_API_URL`).

Opcional: si la web la levantas tú en otra URL, usa `E2E_BASE_URL`
(por defecto `http://localhost:5173`).

## Base de datos: dos modos

### Modo A — BD vacía (recomendado para probar la regla del primer admin)
No hagas nada: la **primera** cuenta registrada desde la web queda con rol
**ADMIN** y las siguientes con **USUARIO** (regla del negocio). El spec
`00-registro-admin.spec.js` la verifica de punta a punta.

### Modo B — Con admin seed (opcional)
Ejecuta el script **`e2e/seed-admin.sql`** en MySQL (después de haber arrancado
auth-service una vez, para que exista la tabla `users`):

- email: `admin@bgaquarium.cl`
- password: `Admin12345`

Al insertar el admin por SQL la regla del primer usuario queda consumida: los
registrados desde la web serán `USUARIO`. Los specs detectan el modo solos.

> La BD debe estar "limpia" de corridas E2E anteriores (o usar el seed): los
> usuarios de prueba se crean con emails únicos por corrida, pero si corres la
> suite dos veces con la BD sin resetear, la regla del primer admin ya no aplica.

## Ejecutar

```bash
# Suite completa (levanta la web automáticamente si no está corriendo)
npm run test:e2e

# Modo interactivo (recomendado para depurar)
npm run test:e2e:ui

# Ver el informe HTML de la última corrida
npm run test:e2e:report
```

Variables útiles:

| Variable | Efecto |
| --- | --- |
| `VITE_API_URL` | URL base del API para la web (`.env.local`) |
| `E2E_API_URL` | URL base del API para las pruebas (prioridad sobre la anterior) |
| `E2E_BASE_URL` | URL de la web (por defecto `http://localhost:5173`) |

## Qué cubre cada spec

| Spec | Cobertura |
| --- | --- |
| `00-registro-admin.spec.js` | Regla del primer usuario = ADMIN, siguientes = USUARIO (ambos modos de BD) |
| `01-auth.spec.js` | Validaciones de registro, email duplicado (409), login genérico (no revela si el email existe), sesión sin contraseñas en localStorage, logout y rutas protegidas |
| `02-roles.spec.js` | `/cuenta` (usuario) vs `/admin` (admin), cambio de rol reflejado en el próximo login, protección del último admin (409), 403 de usuario normal |
| `03-cuenta.spec.js` | Perfil con datos del token (GET /users/me), expiración de token → redirect a login |
| `04-tienda-carrito.spec.js` | Home, búsqueda, agregar al carrito, checkout con resumen de compra, carrito vacío |

## Notas de diseño

- **Corrida en serie** (`workers: 1`, `fullyParallel: false`): los specs
  dependen del orden (el primero crea los usuarios de la suite).
- Las credenciales de prueba se cachean en `e2e/.auth/users.json` (ignorado por
  git) y se revalidan con login al inicio de cada corrida.
- Los emails incluyen timestamp + aleatorio para respetar el UNIQUE de la BD.
- El logout es "mejor esfuerzo": si el backend no responde, la sesión local
  siempre queda cerrada (comportamiento verificado en los tests).
