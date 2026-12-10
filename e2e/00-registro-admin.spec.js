// E2E — Regla del primer usuario: el PRIMER usuario registrado queda ADMIN y
// los siguientes USUARIO. Corre primero (nombre 00-) porque necesita la BD
// vacía para observar la regla completa.
//
// Modos soportados:
//  - BD vacía            → el primer registrado queda ADMIN (regla completa).
//  - Con seed-admin.sql  → el admin ya fue insertado por SQL (la regla se
//                          consumió): se verifica que el siguiente usuario
//                          registrado quede USUARIO.
import { test, expect } from '@playwright/test';
import {
  API_URL,
  SEED_ADMIN,
  uniqueEmail,
  registerViaUi,
  loginViaUi,
  readSession,
  readUsers,
  writeUsers,
} from './helpers.js';

async function existeAdminSeed(request) {
  const res = await request.post(`${API_URL}/auth/login`, {
    data: { email: SEED_ADMIN.email, password: SEED_ADMIN.password },
  });
  return res.ok();
}

test.describe('00 · Regla del primer usuario', () => {
  test('el primer usuario registrado en BD vacía queda ADMIN', async ({ page, request }) => {
    const seed = await existeAdminSeed(request);
    test.skip(seed, 'La BD ya contiene el admin seed: la regla del primer usuario ya fue consumida.');

    const email = uniqueEmail('e2e-admin');
    const error = await registerViaUi(page, {
      nombre: 'Admin E2E',
      email,
      password: 'Admin12345',
    });
    expect(error).toBeNull();

    // El login del primer usuario debe aterrizar en el panel de admin
    await loginViaUi(page, email, 'Admin12345');
    await expect(page).toHaveURL(/\/admin/);

    const sesion = await readSession(page);
    expect(sesion.user.rol).toBe('ADMIN');

    // Se cachean las credenciales para el resto de la suite
    writeUsers({
      modo: 'vacia',
      admin: { nombre: 'Admin E2E', email, password: 'Admin12345', rol: 'ADMIN' },
      usuario: null,
    });
  });

  test('los siguientes usuarios registrados quedan USUARIO', async ({ page, request }) => {
    const seed = await existeAdminSeed(request);

    const email = uniqueEmail('e2e-user');
    const error = await registerViaUi(page, {
      nombre: 'Usuario E2E',
      email,
      password: 'User12345',
    });
    expect(error).toBeNull();

    await loginViaUi(page, email, 'User12345');
    await expect(page).toHaveURL(/\/cuenta/);

    const sesion = await readSession(page);
    expect(sesion.user.rol).toBe('USUARIO');

    // Completar el caché de usuarios para el resto de la suite
    const prev = readUsers();
    const usuario = { nombre: 'Usuario E2E', email, password: 'User12345', rol: 'USUARIO' };
    if (seed) {
      writeUsers({
        modo: 'seed',
        admin: { nombre: 'Administrador', ...SEED_ADMIN, rol: 'ADMIN' },
        usuario,
      });
    } else {
      writeUsers({ ...prev, usuario });
    }
  });

  test('el usuario del seed tiene rol ADMIN', async ({ page, request }) => {
    const seed = await existeAdminSeed(request);
    test.skip(!seed, 'No hay admin seed: el admin lo creó el primer registro (caso BD vacía).');

    await loginViaUi(page, SEED_ADMIN.email, SEED_ADMIN.password);
    await expect(page).toHaveURL(/\/admin/);

    const sesion = await readSession(page);
    expect(sesion.user.rol).toBe('ADMIN');
  });
});
