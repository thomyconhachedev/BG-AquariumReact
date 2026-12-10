// E2E — Tienda, búsqueda y carrito (datos locales del front).
import { test, expect } from '@playwright/test';

test.describe('04 · Tienda y carrito', () => {
  test('la home muestra la navegación y las categorías', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('nav.nav-list')).toBeVisible();
    // La home muestra las tarjetas de categoría (el catálogo vive en /shop)
    await expect(page.locator('.category-card').first()).toBeVisible();
    await expect(page.locator('a[href*="shop"]').first()).toBeVisible();
  });

  test('la búsqueda filtra productos por nombre', async ({ page }) => {
    await page.goto('/');
    await page.locator('input.busqueda').fill('Betta');
    await page.locator('button.btn_busqueda').click();

    await expect(page).toHaveURL(/\/shop\?q=Betta/);
    await expect(page.locator('.shop-search__count')).toBeVisible();
    const nombres = page.locator('.product-card__name');
    await expect(nombres.first()).toContainText('Betta');
  });

  test('agregar un producto al carrito actualiza el badge', async ({ page }) => {
    await page.goto('/shop');

    // Abrir el detalle del primer producto con variantes
    await page.locator('.product-card').first().click();
    await expect(page.locator('.product-modal')).toBeVisible();

    // Seleccionar sexo y agregar al carrito
    const genero = page.locator('.product-modal__gender-btn', { hasText: 'Macho' });
    if (await genero.isVisible().catch(() => false)) {
      await genero.click();
    }
    await page.locator('.product-modal__add').click();

    await expect(page.locator('.cart-badge')).toHaveText('1');
  });

  test('el carrito muestra lo agregado y permite comprar', async ({ page, request }) => {
    // Usuario logueado: el checkout requiere cuenta (email del pedido)
    const { ensureUsers, loginViaUi } = await import('./helpers.js');
    const users = await ensureUsers(request);
    await loginViaUi(page, users.usuario.email, users.usuario.password);

    await page.goto('/shop');
    await page.locator('.product-card').first().click();
    const genero = page.locator('.product-modal__gender-btn', { hasText: 'Macho' });
    if (await genero.isVisible().catch(() => false)) {
      await genero.click();
    }
    await page.locator('.product-modal__add').click();

    // Ir al carrito y completar los datos de envío
    await page.goto('/carrito');
    await expect(page.locator('.cart-full__checkout-btn')).toBeVisible();
    await page.locator('input[placeholder="Nombre completo"]').fill('Usuario E2E');
    await page.locator('input[placeholder="Correo de contacto"]').fill(users.usuario.email);
    await page.locator('input[placeholder="Dirección de envío"]').fill('Calle Falsa 123');
    await page.locator('.cart-full__checkout-btn').click();

    // Resumen de compra exitosa
    await expect(page.locator('.cart-success')).toBeVisible();
  });

  test('el carrito vacío muestra su estado inicial', async ({ page }) => {
    await page.goto('/carrito');
    await expect(page.locator('.cart-full__empty')).toContainText('vacío');
  });
});
