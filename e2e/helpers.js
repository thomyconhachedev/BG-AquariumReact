// Utilidades compartidas de las pruebas E2E de BG-AquariumReact.
// La web corre en local (Vite) y los microservicios en EC2: la URL del
// auth-service se toma de E2E_API_URL, VITE_AUTH_URL o VITE_API_URL
// (las mismas que usa el front en src/config.js).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUTH_DIR = path.join(__dirname, '.auth');
const USERS_FILE = path.join(AUTH_DIR, 'users.json');

export const API_URL = (
  process.env.E2E_API_URL ||
  process.env.VITE_AUTH_URL ||
  process.env.VITE_API_URL ||
  'http://184.192.22.44:8080/api/v1'
).replace(/\/+$/, '');

// Credenciales del admin creado con el script e2e/seed-admin.sql.
export const SEED_ADMIN = { email: 'admin@bgaquarium.cl', password: 'Admin12345' };

// Email único por registro para no chocar con el UNIQUE de la BD entre corridas.
export function uniqueEmail(prefix = 'e2e') {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@test.cl`;
}

export function readUsers() {
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch {
    return null;
  }
}

export function writeUsers(data) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
}

async function registrarViaApi(request, { nombre, email, password }) {
  const res = await request.post(`${API_URL}/auth/register`, {
    data: { nombre, email, password },
  });
  if (!res.ok()) {
    throw new Error(`Registro API falló (${res.status()}): ${await res.text()}`);
  }
  return res.json();
}

async function loginValido(request, { email, password }) {
  const res = await request.post(`${API_URL}/auth/login`, {
    data: { email, password },
  });
  return res.ok();
}

/**
 * Garantiza que existan un admin y un usuario normal y devuelve sus
 * credenciales. Modos posibles:
 *  - 'seed'   : existe el admin del script SQL (admin@bgaquarium.cl).
 *  - 'vacia'  : BD vacía; el PRIMER usuario registrado queda ADMIN (regla del
 *               negocio) y el siguiente USUARIO.
 * El resultado queda cacheado en e2e/.auth/users.json entre specs y corridas.
 */
export async function ensureUsers(request) {
  const cached = readUsers();
  if (cached && (await loginValido(request, cached.admin))) {
    return cached;
  }

  let modo;
  let admin;

  const seedLogin = await request.post(`${API_URL}/auth/login`, {
    data: { email: SEED_ADMIN.email, password: SEED_ADMIN.password },
  });

  if (seedLogin.ok()) {
    modo = 'seed';
    admin = { nombre: 'Administrador', ...SEED_ADMIN, rol: 'ADMIN' };
  } else {
    modo = 'vacia';
    // En BD vacía el primer registrado queda ADMIN (y el segundo USUARIO).
    const email = uniqueEmail('e2e-admin');
    const body = await registrarViaApi(request, {
      nombre: 'Admin E2E',
      email,
      password: 'Admin12345',
    });
    const rol = body?.user?.rol ?? body?.rol ?? 'ADMIN';
    if (String(rol).toUpperCase() !== 'ADMIN') {
      throw new Error(
        `El primer usuario registrado no quedó ADMIN (quedó ${rol}). ` +
          'La BD no estaba vacía y no hay admin seed: resetea db_auth o ejecuta e2e/seed-admin.sql.'
      );
    }
    admin = { email, password: 'Admin12345', rol: 'ADMIN' };
  }

  // Usuario normal: registrado después del admin => siempre USUARIO.
  const emailU = uniqueEmail('e2e-user');
  const bodyU = await registrarViaApi(request, {
    nombre: 'Usuario E2E',
    email: emailU,
    password: 'User12345',
  });
  const rolU = bodyU?.user?.rol ?? bodyU?.rol ?? 'USUARIO';
  const usuario = {
    nombre: 'Usuario E2E',
    email: emailU,
    password: 'User12345',
    rol: String(rolU).toUpperCase(),
  };

  const data = { modo, admin, usuario };
  writeUsers(data);
  return data;
}

// ─── Interacción con la UI ────────────────────────────────────────────────

export async function loginViaUi(page, email, password) {
  await page.goto('/login');
  await page.locator('input.email').fill(email);
  await page.locator('input.password').fill(password);
  await page.locator('button.btn_login').click();
  await page.waitForURL(/\/(cuenta|admin)/);
}

// Registra desde el formulario de la web (modo registro de /login).
// Devuelve el texto del error si lo hubo, o null si el registro fue exitoso.
export async function registerViaUi(page, { nombre, email, password }) {
  await page.goto('/login');
  await page.locator('.login-link').click(); // "Regístrate aquí"
  await page.locator('input.email').fill(email);
  await page.locator('input.fullname').fill(nombre);
  await page.locator('input.password').fill(password);
  await page.locator('button.btn_register').click();

  // Éxito => el formulario vuelve a "Iniciar sesión"; error => .login-error
  await page
    .waitForFunction(
      () => {
        const err = document.querySelector('.login-error');
        const h2 = document.querySelector('.login-card h2');
        return Boolean((err && err.textContent.trim()) || (h2 && h2.textContent.includes('Iniciar')));
      },
      { timeout: 15000 }
    )
    .catch(() => {});

  const error = await page.locator('.login-error').textContent().catch(() => null);
  return error && error.trim() ? error : null;
}

export async function readSession(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('sesionActiva');
    return raw ? JSON.parse(raw) : null;
  });
}

export async function logoutViaUi(page) {
  const boton = page.locator('.logout-btn');
  if (await boton.isVisible().catch(() => false)) {
    await boton.click();
    await page.waitForURL(/\/login/);
  }
}
