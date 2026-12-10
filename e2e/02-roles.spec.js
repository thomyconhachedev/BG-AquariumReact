// E2E — Roles y protección de rutas (ProtectedRoute + JWT con claim `rol`).
import { test, expect } from '@playwright/test';
import { ensureUsers, uniqueEmail, registerViaUi, loginViaUi, API_URL } from './helpers.js';

test.describe('02 · Roles', () => {
  test('el usuario normal accede a /cuenta y no a /admin', async ({ page, request }) => {
    const users = await ensureUsers(request);
    await loginViaUi(page, users.usuario.email, users.usuario.password);
    await expect(page).toHaveURL(/\/cuenta/);

    // /admin está reservado al rol admin: redirige a /login
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);
  });

  test('el admin accede a /admin', async ({ page, request }) => {
    const users = await ensureUsers(request);
    await loginViaUi(page, users.admin.email, users.admin.password);
    await expect(page).toHaveURL(/\/admin/);
  });

  test('cambio de rol: el usuario promovido accede a /admin en su próximo login', async ({
    page,
    request,
  }) => {
    // Se usa la API del stack real (la UI aún no tiene pantalla de gestión de roles).
    const users = await ensureUsers(request);

    // Usuario temporal para no alterar los usuarios base de la suite
    const email = uniqueEmail('e2e-rol');
    await registerViaUi(page, { nombre: 'Cambio Rol', email, password: 'clave12345' });
    await loginViaUi(page, email, 'clave12345');

    // Token del admin para llamar PUT /users/{id}/role
    const login = await request.post(`${API_URL}/auth/login`, {
      data: { email: users.admin.email, password: users.admin.password },
    });
    const { token } = await login.json();
    const me = await request.get(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    // El id del usuario temporal sale de buscarlo por email con el admin
    const listado = await request.get(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const usuarios = await listado.json();
    const temporal = usuarios.find((u) => u.email === email);
    expect(temporal).toBeTruthy();

    // Promover a ADMIN
    const promocion = await request.put(`${API_URL}/users/${temporal.id}/role`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { rol: 'ADMIN' },
    });
    expect(promocion.ok()).toBeTruthy();

    // En el próximo login el usuario ya entra a /admin
    await page.goto('/login');
    await loginViaUi(page, email, 'clave12345');
    await expect(page).toHaveURL(/\/admin/);

    // Restaurar el rol USUARIO para dejar el entorno como estaba
    const restaurar = await request.put(`${API_URL}/users/${temporal.id}/role`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { rol: 'USUARIO' },
    });
    expect(restaurar.ok()).toBeTruthy();
    expect(me.ok()).toBeTruthy();
  });

  test('el último admin no puede ser degradado (protección 409)', async ({ request }) => {
    const users = await ensureUsers(request);
    const login = await request.post(`${API_URL}/auth/login`, {
      data: { email: users.admin.email, password: users.admin.password },
    });
    const { token, user } = await login.json();

    const respuesta = await request.put(`${API_URL}/users/${user.id}/role`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { rol: 'USUARIO' },
    });
    expect(respuesta.status()).toBe(409);
    const cuerpo = await respuesta.json();
    expect(cuerpo.message).toContain('único administrador');
  });

  test('un usuario normal no administra usuarios (403)', async ({ request }) => {
    const users = await ensureUsers(request);
    const login = await request.post(`${API_URL}/auth/login`, {
      data: { email: users.usuario.email, password: users.usuario.password },
    });
    const { token } = await login.json();

    const listado = await request.get(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(listado.status()).toBe(403);
  });
});
