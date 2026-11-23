import { fireEvent } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import Cart from './Cart'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { makeSession } from '../../test-support/mocks'

const ITEM = {
  name: 'Pez Betta (Negro) - Macho',
  price: 15000,
  img: '/test.jpg',
  variantId: 'betta-negro',
  qty: 1,
}

function seed({ cart = [], stock = { 'betta-negro': 10 }, session = null } = {}) {
  sessionStorage.clear()
  sessionStorage.setItem('bg_cart', JSON.stringify(cart))
  sessionStorage.setItem('bg_stock', JSON.stringify(stock))
  localStorage.clear()
  if (session) localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))
}

function renderCart({ cart, stock, session } = {}) {
  seed({ cart, stock, session })
  return renderWithProviders(
    <Routes>
      <Route path="/carrito" element={<Cart />} />
      <Route path="/shop" element={<div>SHOP PAGE</div>} />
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

  beforeEach(() => {
    window.scrollTo = () => {}
  })

  afterEach(() => {
    window.scrollTo = originalScrollTo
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

    fireEvent.click(container.querySelector('.cart-full__item-remove'))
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

  it('bloquea la compra si el stock no alcanza para lo pedido', () => {
    const { getByText } = renderCart({ cart: [{ ...ITEM, qty: 5 }], stock: { 'betta-negro': 1 } })

    fireEvent.click(getByText('Finalizar compra'))

    expect(getByText('Stock insuficiente')).toBeTruthy()
  })

  it('pide iniciar sesión al confirmar un pedido sin sesión activa', () => {
    const { getByText, getByPlaceholderText } = renderCart({ cart: [ITEM] })

    fillShipping(getByPlaceholderText)
    fireEvent.click(getByText('Finalizar compra'))
    expect(getByText('¡Compra exitosa!')).toBeTruthy()

    fireEvent.click(getByText('Volver a la tienda'))
    expect(getByText('Inicia sesión')).toBeTruthy()
  })

  it('crea el pedido, descuenta stock, vacía el carrito y navega a la tienda', () => {
    const session = { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' }
    const { getByText, getByPlaceholderText } = renderCart({ cart: [ITEM], session })

    fillShipping(getByPlaceholderText)
    fireEvent.click(getByText('Finalizar compra'))
    expect(getByText('¡Compra exitosa!')).toBeTruthy()

    fireEvent.click(getByText('Volver a la tienda'))

    expect(getByText('SHOP PAGE')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('bg_orders')).length).toBe(1)
    expect(JSON.parse(sessionStorage.getItem('bg_stock'))['betta-negro']).toBe(9)
    expect(JSON.parse(sessionStorage.getItem('bg_cart')).length).toBe(0)
  })
})
