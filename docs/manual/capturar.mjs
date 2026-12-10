// Captura los pantallazos del Manual de Usuario con Playwright.
// Uso:  node docs/manual/capturar.mjs
// Requiere: dev server en http://localhost:5173 y los 3 microservicios locales.
//
// Notas de flujo del proyecto:
//  - El registro NO inicia sesión (handleRegister hace setMode('login')).
//  - El PRIMER usuario registrado queda con rol ADMIN y es el único que puede
//    entrar a /admin; los siguientes quedan USUARIO y entran a /cuenta.
//    Por eso se crean dos cuentas: admin@ (ADMIN) y cliente@ (USUARIO).
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')
const outDir = path.join(root, 'docs', 'img', 'manual')
const BASE = process.env.MANUAL_BASE_URL || 'http://localhost:5173'

const ADMIN = { email: 'admin@bgaquarium.cl', pass: 'Secreto123', nombre: 'Equipo BG Aquarium' }
const CLIENTE = { email: 'cliente@bgaquarium.cl', pass: 'Secreto123', nombre: 'Cliente BG Aquarium' }

await mkdir(outDir, { recursive: true })

// El PRIMER usuario registrado por auth-service recibe el rol ADMIN.
// Se registra aquí por API para que quede como administrador antes de que
// el guion registre al cliente (que debe quedar como USUARIO).
async function preSembrarAdmin() {
  const res = await fetch('http://localhost:8081/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre: ADMIN.nombre, email: ADMIN.email, password: ADMIN.pass }),
  })
  console.log(`Pre-semilla admin@ -> ${res.status} ${res.status === 409 ? '(ya existía)' : ''}`)
}
await preSembrarAdmin()

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 1366, height: 900 },
  deviceScaleFactor: 2,
  locale: 'es-CL',
})
const page = await ctx.newPage()

let ok = 0
let fail = 0

async function capturar(nombre, { fullPage = false, espera = 700 } = {}) {
  await page.waitForTimeout(espera)
  await page.screenshot({ path: path.join(outDir, nombre + '.png'), fullPage })
  console.log(`OK   ${nombre}.png`)
  ok++
}

async function ir(url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForTimeout(600)
}

async function probar(nombre, fn) {
  try {
    await fn()
  } catch (e) {
    console.log(`FAIL ${nombre}: ${String(e.message).split('\n')[0]}`)
    fail++
  }
}

async function abrirRegistro() {
  await ir('/login')
  await page.locator('.login-link').first().click()
  await page.waitForTimeout(300)
}

// Registra (ignora 409 si ya existe) e inicia sesión.
async function asegurarSesion(u) {
  await abrirRegistro()
  await page.locator('.fullname').first().fill(u.nombre)
  await page.locator('.email').first().fill(u.email)
  await page.locator('.password').first().fill(u.pass)
  await page.locator('.btn_register').first().click()
  await page.waitForTimeout(2500)

  await ir('/login')
  await page.locator('.email').first().fill(u.email)
  await page.locator('.password').first().fill(u.pass)
  await page.locator('.btn_login').first().click()
  await page.waitForURL((r) => !r.pathname.includes('/login'), { timeout: 20000 })
  await page.waitForTimeout(1200)
}

async function cerrarSesion() {
  await page.evaluate(() => localStorage.removeItem('sesionActiva'))
  await ir('/')
}

// ============================================================ FASE 1
// Vistas públicas (sin sesión)
await probar('m01-home-hero', async () => {
  await ir('/')
  await capturar('m01-home-hero')
})

await probar('m02-home-variedad', async () => {
  await page.evaluate(() => window.scrollTo(0, 780))
  await capturar('m02-home-variedad')
})

await probar('m03-home-nosotros', async () => {
  await ir('/#nosotros')
  await page.evaluate(() => document.querySelector('#nosotros')?.scrollIntoView())
  await capturar('m03-home-nosotros')
})

await probar('m04-login', async () => {
  await ir('/login')
  await capturar('m04-login')
})

await probar('m05-registro', async () => {
  await page.locator('.login-link').first().click()
  await page.waitForTimeout(400)
  await capturar('m05-registro')
})

await probar('m06-login-error', async () => {
  await ir('/login')
  await page.locator('.email').first().fill('no-existe@bgaquarium.cl')
  await page.locator('.password').first().fill('clave-mala')
  await page.locator('.btn_login').first().click()
  await page.waitForSelector('.login-error', { timeout: 10000 })
  await capturar('m06-login-error')
})

// ============================================================ FASE 2
// Tienda (pública)
await probar('m07-shop', async () => {
  await ir('/shop')
  await page.waitForSelector('.product-card', { timeout: 20000 })
  await capturar('m07-shop')
})

await probar('m08-busqueda', async () => {
  await ir('/shop?q=betta')
  await page.waitForSelector('.shop-search', { timeout: 20000 })
  await capturar('m08-busqueda')
})

await probar('m09-modal-producto', async () => {
  await ir('/shop')
  await page.waitForSelector('.product-card', { timeout: 20000 })
  await page.locator('.product-card').first().click()
  await page.waitForTimeout(1000)
  await capturar('m09-modal-producto')
})

// ============================================================ FASE 3
// Registro e inicio de sesión (rol USUARIO -> /cuenta)
await probar('m10-registro', async () => {
  await abrirRegistro()
  await page.locator('.fullname').first().fill(CLIENTE.nombre)
  await page.locator('.email').first().fill(CLIENTE.email)
  await page.locator('.password').first().fill(CLIENTE.pass)
  await page.waitForTimeout(400)
  await capturar('m10-registro')
  await page.locator('.btn_register').first().click()
  await page.waitForTimeout(2500)
})

await probar('m11-sesion-iniciada', async () => {
  await ir('/login')
  await page.locator('.email').first().fill(CLIENTE.email)
  await page.locator('.password').first().fill(CLIENTE.pass)
  await page.locator('.btn_login').first().click()
  await page.waitForURL((r) => !r.pathname.includes('/login'), { timeout: 20000 })
  await page.waitForTimeout(1500)
  await capturar('m11-sesion-iniciada')
})

// ============================================================ FASE 4
// Carrito y compra
await probar('m12-anadir-carrito', async () => {
  await ir('/shop')
  await page.waitForSelector('.product-card', { timeout: 20000 })
  await page.locator('.product-card').first().click()
  await page.waitForTimeout(900)
  await page.locator('button', { hasText: /A[ñn]adir al carrito/i }).first().click({ timeout: 15000 })
  await page.waitForTimeout(1500)
  await capturar('m12-anadir-carrito')
})

await probar('m13-carrito', async () => {
  await ir('/carrito')
  await page.waitForTimeout(1800)
  await capturar('m13-carrito')
})

await probar('m14-datos-envio', async () => {
  await ir('/carrito')
  await page.waitForTimeout(1200)
  await page.getByPlaceholder('Nombre completo').fill(CLIENTE.nombre)
  await page.getByPlaceholder('Correo de contacto').fill(CLIENTE.email)
  await page.getByPlaceholder('Dirección de envío').fill('Av. Libertador 1234, Santiago')
  await page.getByPlaceholder('Teléfono (opcional)').fill('+56 9 8765 4321')
  await page.waitForTimeout(500)
  await capturar('m14-datos-envio')
})

await probar('m15-compra-exitosa', async () => {
  await page.locator('button', { hasText: /Finalizar compra/i }).first().click({ timeout: 15000 })
  await page.waitForTimeout(4500)
  await capturar('m15-compra-exitosa')
})

// ============================================================ FASE 5
// Cuenta del cliente (rol USUARIO)
await probar('m16-cuenta', async () => {
  await ir('/cuenta')
  await page.waitForTimeout(1800)
  await capturar('m16-cuenta')
})

await probar('m17-footer', async () => {
  await ir('/')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await capturar('m17-footer')
})

// ============================================================ FASE 6
// Panel de administración (rol ADMIN)
await probar('m18-admin-ordenes', async () => {
  await cerrarSesion()
  await ir('/login')
  await page.locator('.email').first().fill(ADMIN.email)
  await page.locator('.password').first().fill(ADMIN.pass)
  await page.locator('.btn_login').first().click()
  await page.waitForURL((r) => !r.pathname.includes('/login'), { timeout: 20000 })
  await page.waitForTimeout(1500)
  await ir('/admin')
  await page.waitForTimeout(1800)
  await capturar('m18-admin-ordenes')
})

// ============================================================ FASE 7
// Responsividad
async function movil(nombre, url, esperaSelector) {
  const c = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    locale: 'es-CL',
  })
  const p = await c.newPage()
  await p.goto(BASE + url, { waitUntil: 'networkidle', timeout: 30000 })
  if (esperaSelector) await p.waitForSelector(esperaSelector, { timeout: 20000 }).catch(() => {})
  await p.waitForTimeout(1200)
  await p.screenshot({ path: path.join(outDir, nombre + '.png') })
  console.log(`OK   ${nombre}.png`)
  ok++
  await c.close()
}

await probar('m19-home-movil', () => movil('m19-home-movil', '/'))
await probar('m20-shop-movil', () => movil('m20-shop-movil', '/shop', '.product-card'))

await browser.close()
console.log(`\nCapturas: ${ok}   Fallidas: ${fail}`)
console.log(`Salida: ${outDir}`)

// El enunciado exige que cada imagen tenga borde de 1px negro.
const { spawnSync } = await import('node:child_process')
const borde = spawnSync(
  'powershell',
  ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(here, 'borde.ps1'), '-Carpeta', outDir],
  { encoding: 'utf8' },
)
console.log((borde.stdout || '').trim() || (borde.stderr || '').trim())
