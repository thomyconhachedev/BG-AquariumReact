import { fireEvent, waitFor } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Cart from './Cart'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock, makeSession } from '../../test-support/mocks'

const ITEM = {
  name: 'Pez Betta (Negro) - Macho',
  price: 15000,
  img: '/test.jpg',
  variantId: 'betta-negro',
  qty: 1,
}

const ORDER_RESPONSE = {
  id: 42,
  number: 'ORD-2026-00042',
  tracking: 'BGA-9F3K2X',
  status: 'pendiente',
  subtotal: 15000,
  discount: 0,
  total: 15000,
  itemsCount: 1,
  emailUsuario: 'ana@test.com',
  items: [{ name: ITEM.name, variantId: ITEM.variantId, price: 15000, qty: 1 }],
}

function seed({ cart = [], session = null } = {}) {
  sessionStorage.clear()
  sessionStorage.setItem('bg_cart', JSON.stringify(cart))
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))
}

function renderCart({ cart, session, fetchRoutes } = {}) {
  seed({ cart, session })
  globalThis.fetch = createFetchMock(fetchRoutes ?? [])
  return renderWithProviders(
    <Routes>
      <Route path="/carrito" element={<Cart />} />
      <Route path="/shop" element={<div>SHOP PAGE</div>} />
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
    </Routes>,
    { initialEntries: ['/carrito'] }
  )
}

function fillShipping(getByPlaceholderText) {
  fireEvent.change(getByPlaceholderText('Nombre completo'), { target: { value: 'Ana Pérez' } })
  fireEvent.change(getByPlaceholderText('Correo de contacto'), { target: { value: 'ana@test.com' } })
  fireEvent.change(getByPlaceholderText('Dirección de envío'), { target: { value: 'Calle 1, 123' } })
}

describe('Cart', () => {
  const originalScrollTo = window.scrollTo
  let originalFetch

  beforeEach(() => {
    window.scrollTo = () => {}
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    window.scrollTo = originalScrollTo
    globalThis.fetch = originalFetch
    sessionStorage.clear()
    localStorage.clear()
  })

  it('muestra el estado vacío con enlace a la tienda', () => {
    const { getByText } = renderCart()

    expect(getByText('Tu carrito está vacío.')).toBeTruthy()
    expect(getByText('Ir a la tienda')).toBeTruthy()
  })

  it('lista los productos, aplica el descuento por pareja y muestra totales', () => {
    const cart = [
      { ...ITEM, name: 'Pez Betta (Negro) - Macho' },
      { ...ITEM, name: 'Pez Betta (Negro) - Hembra' },
    ]
    const { container, getByText } = renderCart({ cart })

    expect(container.querySelectorAll('.cart-full__item').length).toBe(2)
    expect(getByText('Descuento pareja (-10%)')).toBeTruthy()
    expect(container.querySelector('.cart-full__summary-row--total').textContent).toContain(
      '$27.000'
    )
  })

  it('permite cambiar cantidades y eliminar productos', () => {
    const { container } = renderCart({ cart: [ITEM] })

    fireEvent.click(container.querySelector('[aria-label="Aumentar cantidad"]'))
    expect(container.querySelector('.cart-full__item-qty').textContent).toBe('2')

    fireEvent.click(container.querySelector('[aria-label="Disminuir cantidad"]'))
    expect(container.querySelector('.cart-full__item-qty').textContent).toBe('1')

    fireEvent.click(container.querySelector('[aria-label="Eliminar producto del carrito"]'))
    expect(container.querySelectorAll('.cart-full__item').length).toBe(0)
  })

  it('exige los datos de envío antes de confirmar', () => {
    const { getByText, queryByText } = renderCart({ cart: [ITEM] })

    fireEvent.click(getByText('Finalizar compra'))

    expect(getByText('BG-Aquarium')).toBeTruthy()
    expect(getByText('Completa los datos de envío para continuar.')).toBeTruthy()

    fireEvent.click(getByText('Entendido'))
    expect(queryByText('Completa los datos de envío para continuar.')).toBeNull()
  })

  it('pide iniciar sesión al confirmar un pedido sin sesión activa', () => {
    const { getByText, getByPlaceholderText } = renderCart({ cart: [ITEM] })

    fillShipping(getByPlaceholderText)
    fireEvent.click(getByText('Finalizar compra'))

    expect(getByText('Inicia sesión')).toBeTruthy()
    expect(globalThis.fetch.calls.length).toBe(0)
  })

  it('crea el pedido con POST /orders y muestra number y tracking reales', async () => {
    const session = { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' }
    const SERVER_CART = {
      id: 9,
      userId: 1,
      items: [
        {
          id: 55,
          name: ITEM.name,
          variantId: ITEM.variantId,
          variantLabel: 'Negro',
          price: ITEM.price,
          qty: 1,
          img: ITEM.img,
          subtotal: ITEM.price,
        },
      ],
      itemsCount: 1,
      subtotal: 15000,
      discount: 0,
      total: 15000,
    }
    const { getByText, getByPlaceholderText, findByText } = renderCart({
      cart: [], // con sesión el carrito vive en el order-service
      session,
      fetchRoutes: [
        { method: 'GET', path: '/cart/current', status: 200, body: SERVER_CART },
        { method: 'GET', path: '/orders/mine', status: 200, body: [] },
        { method: 'POST', path: '/orders/checkout', status: 201, body: ORDER_RESPONSE },
        { method: 'DELETE', path: '/cart/clear', status: 200, body: { items: [], itemsCount: 0, subtotal: 0, discount: 0, total: 0 } },
      ],
    })

    // Se espera a que el carrito se hidrate desde el servidor (syncing=false).
    await findByText(/Pez Betta/)
    await waitFor(() => expect(getByText('Finalizar compra').disabled).toBe(false))

    fillShipping(getByPlaceholderText)
    fireEvent.click(getByText('Finalizar compra'))

    await findByText('¡Compra exitosa!')
    expect(getByText(/ORD-2026-00042/)).toBeTruthy()
    expect(getByText(/BGA-9F3K2X/)).toBeTruthy()

    const checkoutCall = globalThis.fetch.callsTo('/orders/checkout').find((c) => c.method === 'POST')
    expect(checkoutCall).toBeTruthy()
    expect(checkoutCall.body.direccion).toBe('Calle 1, 123')

    fireEvent.click(getByText('Volver a la tienda'))
    expect(getByText('SHOP PAGE')).toBeTruthy()
  })

  it('muestra los conflicts de stock cuando el backend responde 409', async () => {
    const session = { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' }
    const SERVER_CART = {
      id: 9,
      userId: 1,
      items: [
        {
          id: 55,
          name: ITEM.name,
          variantId: ITEM.variantId,
          variantLabel: 'Negro',
          price: ITEM.price,
          qty: 5,
          img: ITEM.img,
          subtotal: ITEM.price * 5,
        },
      ],
      itemsCount: 5,
      subtotal: 75000,
      discount: 0,
      total: 75000,
    }
    const { getByText, getByPlaceholderText, findByText } = renderCart({
      cart: [],
      session,
      fetchRoutes: [
        { method: 'GET', path: '/cart/current', status: 200, body: SERVER_CART },
        { method: 'GET', path: '/orders/mine', status: 200, body: [] },
        {
          method: 'POST',
          path: '/orders/checkout',
          status: 409,
          body: {
            status: 409,
            error: 'Conflict',
            message: 'No hay stock suficiente',
            details: { conflicts: [{ variantId: 'betta-negro', requested: 5, available: 1 }] },
          },
        },
      ],
    })

    await findByText(/Pez Betta/)
    await waitFor(() => expect(getByText('Finalizar compra').disabled).toBe(false))

    fillShipping(getByPlaceholderText)
    fireEvent.click(getByText('Finalizar compra'))

    await findByText('Stock insuficiente')
    expect(getByText(/disponible 1, pediste 5/)).toBeTruthy()
  })
})
