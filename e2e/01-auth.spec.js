// E2E — Identidad y acceso (auth-service): registro, login y logout.
// La BD arranca vacía (o con el admin seed): los emails son únicos por corrida.
import { test, expect } from '@playwright/test';
import {
  ensureUsers,
  uniqueEmail,
  registerViaUi,
  loginViaUi,
  readSession,
  logoutViaUi,
} from './helpers.js';

test.describe('01 · Autenticación', () => {
  test('registro rechaza campos inválidos con mensajes claros', async ({ page }) => {
    // Nombre vacío → validación local
    let error = await registerViaUi(page, {
      nombre: '',
      email: uniqueEmail(),
      password: 'clave12345',
    });
    expect(error).toContain('Todos los campos son obligatorios');

    // Contraseña corta → validación local (mínimo 8, igual que auth-service)
    error = await registerViaUi(page, {
      nombre: 'Ana Torres',
      email: uniqueEmail(),
      password: 'corta',
    });
    expect(error).toContain('al menos 8 caracteres');

    // Email inválido → validación local
    error = await registerViaUi(page, {
      nombre: 'Ana Torres',
      email: 'no-es-un-correo',
      password: 'clave12345',
    });
    expect(error).toContain('no válido');
  });

  test('registro con email duplicado muestra el error 409 del backend', async ({ page, request }) => {
    const users = await ensureUsers(request);
    const error = await registerViaUi(page, {
      nombre: 'Duplicado',
      email: users.usuario.email,
      password: 'clave12345',
    });
    expect(error).toContain('Ya existe un usuario con el email');
  });

  test('login incorrecto muestra mensaje genérico (no revela si el email existe)', async ({ page }) => {
    // Email inexistente y contraseña mala deben dar exactamente el mismo mensaje
    await page.goto('/login');
    await page.locator('input.email').fill('nadie-existe@test.cl');
    await page.locator('input.password').fill('clave-incorrecta');
    await page.locator('button.btn_login').click();
    const error1 = await page.locator('.login-error').textContent();

    await page.locator('input.email').fill(uniqueEmail('otro'));
    await page.locator('input.password').fill('clave-incorrecta');
    await page.locator('button.btn_login').click();
    const error2 = await page.locator('.login-error').textContent();

    expect(error1).toBeTruthy();
    expect(error2).toBe(error1);
    expect(error1).toContain('Credenciales inválidas');
  });

  test('login correcto crea la sesión sin guardar contraseñas', async ({ page, request }) => {
    const users = await ensureUsers(request);
    await loginViaUi(page, users.usuario.email, users.usuario.password);

    const sesion = await readSession(page);
    expect(sesion).toBeTruthy();
    expect(sesion.token).toBeTruthy();
    expect(sesion.user.email).toBe(users.usuario.email);

    // Nunca debe persistirse la contraseña ni el registro legacy de usuarios
    const storage = await page.evaluate(() => JSON.stringify(localStorage));
    expect(storage).not.toContain(users.usuario.password);
    expect(await page.evaluate(() => localStorage.getItem('usuarios'))).toBeNull();
  });

  test('logout cierra la sesión y protege las rutas privadas', async ({ page, request }) => {
    const users = await ensureUsers(request);
    await loginViaUi(page, users.usuario.email, users.usuario.password);
    await logoutViaUi(page);

    expect(await readSession(page)).toBeNull();

    // /cuenta vuelve a estar protegida: redirige a /login
    await page.goto('/cuenta');
    await expect(page).toHaveURL(/\/login/);
  });
});
