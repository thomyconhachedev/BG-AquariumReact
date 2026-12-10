import { render, act } from '@testing-library/react'
import { CartProvider, useCart } from './CartContext'
import { AuthProvider } from './AuthContext'

// CartContext depende de AuthProvider (modo invitado = sin sesión: el
// carrito vive en sessionStorage; con sesión, en el order-service).
function renderCart() {
  const captured = []
  function Probe() {
    captured.push(useCart())
    return null
  }
  render(
    <AuthProvider>
      <CartProvider>
        <Probe />
      </CartProvider>
    </AuthProvider>
  )
  return { api: () => captured[captured.length - 1] }
}

describe('CartContext (modo invitado)', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('addToCart agrega el ítem, abre el drawer y persiste en sessionStorage', async () => {
    const { api } = renderCart()

    await act(async () => {
      await api().addToCart({ name: 'A', price: 1000, qty: 1 })
    })

    expect(api().cart.length).toBe(1)
    expect(api().isOpen).toBe(true)
    expect(JSON.parse(sessionStorage.getItem('bg_cart')).length).toBe(1)
  })

  it('addToCart combina ítems con el mismo nombre sumando cantidades', async () => {
    const { api } = renderCart()

    await act(async () => {
      await api().addToCart({ name: 'A', price: 1000, qty: 1 })
      await api().addToCart({ name: 'A', price: 1000, qty: 2 })
    })

    expect(api().cart.length).toBe(1)
    expect(api().cart[0].qty).toBe(3)
  })

  it('changeQty ajusta la cantidad y elimina el ítem al llegar a 0', async () => {
    const { api } = renderCart()

    await act(async () => {
      await api().addToCart({ name: 'A', price: 1000, qty: 2 })
      await api().changeQty('A', 1)
    })
    expect(api().cart[0].qty).toBe(3)

    await act(async () => {
      await api().changeQty('A', -3)
    })
    expect(api().cart.length).toBe(0)
  })

  it('removeItem elimina un ítem y clearCart vacía todo', async () => {
    const { api } = renderCart()

    await act(async () => {
      await api().addToCart({ name: 'A', price: 1000, qty: 1 })
      await api().addToCart({ name: 'B', price: 2000, qty: 1 })
    })

    await act(async () => {
      await api().removeItem('A')
    })
    expect(api().cart.map((item) => item.name)).toEqual(['B'])

    await act(async () => {
      await api().clearCart()
    })
    expect(api().cart.length).toBe(0)
  })

  it('getCartTotal y getCartCount calculan los totales', async () => {
    const { api } = renderCart()

    await act(async () => {
      await api().addToCart({ name: 'A', price: 1500, qty: 2 })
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

  it('expone totales locales calculados con la regla de pareja (invitado)', async () => {
    const { api } = renderCart()

    await act(async () => {
      await api().addToCart({ name: 'Pez Betta (Negro) - Macho', price: 15000, qty: 1 })
      await api().addToCart({ name: 'Pez Betta (Negro) - Hembra', price: 15000, qty: 1 })
    })

    expect(api().totals.subtotal).toBe(30000)
    expect(api().totals.discount).toBe(3000)
    expect(api().totals.total).toBe(27000)
  })
})
