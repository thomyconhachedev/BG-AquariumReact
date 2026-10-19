import { render, act } from '@testing-library/react'
import { CartProvider, useCart } from './CartContext'

function renderCart() {
  const captured = []
  function Probe() {
    captured.push(useCart())
    return null
  }
  render(
    <CartProvider>
      <Probe />
    </CartProvider>
  )
  return { api: () => captured[captured.length - 1] }
}

describe('CartContext', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it('addToCart agrega el ítem, abre el drawer y persiste en sessionStorage', () => {
    const { api } = renderCart()

    act(() => {
      api().addToCart({ name: 'A', price: 1000, qty: 1 })
    })

    expect(api().cart.length).toBe(1)
    expect(api().isOpen).toBe(true)
    expect(JSON.parse(sessionStorage.getItem('bg_cart')).length).toBe(1)
  })

  it('addToCart combina ítems con el mismo nombre sumando cantidades', () => {
    const { api } = renderCart()

    act(() => {
      api().addToCart({ name: 'A', price: 1000, qty: 1 })
    })
    act(() => {
      api().addToCart({ name: 'A', price: 1000, qty: 2 })
    })

    expect(api().cart.length).toBe(1)
    expect(api().cart[0].qty).toBe(3)
  })

  it('changeQty ajusta la cantidad y elimina el ítem al llegar a 0', () => {
    const { api } = renderCart()

    act(() => {
      api().addToCart({ name: 'A', price: 1000, qty: 2 })
    })
    act(() => {
      api().changeQty('A', 1)
    })
    expect(api().cart[0].qty).toBe(3)

    act(() => {
      api().changeQty('A', -3)
    })
    expect(api().cart.length).toBe(0)
  })

  it('removeItem elimina un ítem y clearCart vacía todo', () => {
    const { api } = renderCart()

    act(() => {
      api().addToCart({ name: 'A', price: 1000, qty: 1 })
      api().addToCart({ name: 'B', price: 2000, qty: 1 })
    })

    act(() => {
      api().removeItem('A')
    })
    expect(api().cart.map((item) => item.name)).toEqual(['B'])

    act(() => {
      api().clearCart()
    })
    expect(api().cart.length).toBe(0)
  })

  it('getCartTotal y getCartCount calculan los totales', () => {
    const { api } = renderCart()

    act(() => {
      api().addToCart({ name: 'A', price: 1500, qty: 2 })
    })

    expect(api().getCartTotal()).toBe(3000)
    expect(api().getCartCount()).toBe(2)
  })

  it('hidrata el carrito guardado en sessionStorage al montar', () => {
    sessionStorage.setItem('bg_cart', JSON.stringify([{ name: 'X', price: 10, qty: 1 }]))

    const { api } = renderCart()

    expect(api().cart.length).toBe(1)
    expect(api().cart[0].name).toBe('X')
  })
})
