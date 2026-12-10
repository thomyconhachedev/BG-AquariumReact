// E2E — Cuenta propia (/users/me vía GET /users/me) y expiración de sesión.
import { test, expect } from '@playwright/test';
import { ensureUsers, loginViaUi, readSession } from './helpers.js';

test.describe('03 · Cuenta', () => {
  test('/cuenta muestra los datos del usuario autenticado', async ({ page, request }) => {
    const users = await ensureUsers(request);
    await loginViaUi(page, users.usuario.email, users.usuario.password);

    await expect(page.locator('.username')).toHaveText(users.usuario.nombre ?? 'Usuario E2E');
    await expect(page.locator('.correoUser')).toHaveText(users.usuario.email);
  });

  test('token expirado: la sesión se limpia y redirige a /login', async ({ page, request }) => {
    const users = await ensureUsers(request);

    // Sesión con token EXPIRADO (JWT sin firma real; la validación de
    // firma la hace el backend, el front solo lee `exp`). Sin refresh
    // token: auth-service no lo emite, el front solo limpia la sesión.
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 3600 }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const tokenVencido = `eyJhbGciOiJub25lIn0.${payload}.firma`;

    await page.addInitScript((sesion) => {
      localStorage.setItem('sesionActiva', JSON.stringify(sesion));
    }, {
      token: tokenVencido,
      user: { id: 1, nombre: 'Usuario E2E', email: users.usuario.email, rol: 'USUARIO' },
    });

    await page.goto('/cuenta');

    // AuthContext detecta el token vencido, limpia la sesión y redirige
    await expect(page).toHaveURL(/\/login/);
    expect(await readSession(page)).toBeNull();
  });
});
