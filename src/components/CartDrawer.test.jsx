import { render, fireEvent } from '@testing-library/react'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import CartDrawer from './cartDrawer'
import { CartProvider, useCart } from '../contexts/CartContext'
import { AuthProvider } from '../contexts/AuthContext'

const cartItem = {
  name: 'Pez Betta (Negro) - Macho',
  price: 15000,
  img: '/test.jpg',
  variantId: 'betta-negro',
  qty: 1,
}

// CartProvider depende de AuthProvider (sin sesión = modo invitado).
const renderDrawer = () =>
  render(
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <CartDrawer />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )

describe('CartDrawer', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('muestra el mensaje de carrito vacío cuando no hay items', () => {
    const { container } = renderDrawer()
    expect(container.querySelector('.cart-empty').textContent).toBe('Tu carrito está vacío.')
  })

  it('hidrata el carrito desde sessionStorage y lo vuelve a persistir', () => {
    sessionStorage.setItem('bg_cart', JSON.stringify([cartItem]))

    const { container } = renderDrawer()

    expect(container.querySelector('.cart-item__name').textContent).toBe(cartItem.name)
    expect(JSON.parse(sessionStorage.getItem('bg_cart'))[0].name).toBe(cartItem.name)
  })

  it('aumentar la cantidad actualiza el state y el carrito persistido', () => {
    sessionStorage.setItem('bg_cart', JSON.stringify([cartItem]))

    const { container, getByLabelText } = renderDrawer()
    expect(container.querySelector('.cart-item__qty').textContent).toBe('1')

    fireEvent.click(getByLabelText('Aumentar cantidad'))

    expect(container.querySelector('.cart-item__qty').textContent).toBe('2')
    expect(JSON.parse(sessionStorage.getItem('bg_cart'))[0].qty).toBe(2)
  })

  it('muestra el descuento de pareja cuando hay un macho y una hembra', () => {
    const pareja = [
      { ...cartItem, name: 'Pez Betta (Negro) - Macho' },
      { ...cartItem, name: 'Pez Betta (Negro) - Hembra' },
    ]
    sessionStorage.setItem('bg_cart', JSON.stringify(pareja))

    const { container } = renderDrawer()

    expect(container.querySelector('.cart-drawer__discount').textContent).toContain(
      'Descuento pareja (-10%)'
    )
  })
})

describe('CartDrawer — interacción, cierre y checkout', () => {
  function DrawerProbe() {
    const { isOpen, setIsOpen } = useCart()
    return (
      <div>
        <span data-testid="open-state">{String(isOpen)}</span>
        <button type="button" onClick={() => setIsOpen(true)}>
          abrir-carrito
        </button>
      </div>
    )
  }

  const renderWithProbe = (cart = []) => {
    sessionStorage.setItem('bg_cart', JSON.stringify(cart))
    return render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <CartDrawer />
            <DrawerProbe />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    )
  }

  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('abre y cierra el drawer desde el botón de cerrar', () => {
    const { getByTestId, getByText, getByLabelText } = renderWithProbe()

    fireEvent.click(getByText('abrir-carrito'))
    expect(getByTestId('open-state').textContent).toBe('true')

    fireEvent.click(getByLabelText('Cerrar carrito'))
    expect(getByTestId('open-state').textContent).toBe('false')
  })

  it('cierra el drawer al hacer clic en el overlay', () => {
    const { container, getByTestId, getByText } = renderWithProbe()

    fireEvent.click(getByText('abrir-carrito'))
    expect(getByTestId('open-state').textContent).toBe('true')

    fireEvent.click(container.querySelector('.cart-overlay'))
    expect(getByTestId('open-state').textContent).toBe('false')
  })

  it('disminuye la cantidad y elimina el ítem al llegar a 0', () => {
    const { container, getByLabelText } = renderWithProbe([cartItem])

    expect(container.querySelector('.cart-item__qty').textContent).toBe('1')
    fireEvent.click(getByLabelText('Disminuir cantidad'))
    expect(container.querySelector('.cart-empty')).toBeTruthy()
  })

  it('el enlace "Finalizar compra" apunta a /carrito y cierra el drawer', () => {
    const { container, getByTestId, getByText } = renderWithProbe([cartItem])

    fireEvent.click(getByText('abrir-carrito'))
    const link = container.querySelector('.cart-drawer__checkout')
    expect(link.getAttribute('href')).toBe('/carrito')

    fireEvent.click(link)
    expect(getByTestId('open-state').textContent).toBe('false')
  })

  it('muestra "Ver carrito completo" solo cuando hay productos', () => {
    const empty = renderWithProbe([])
    expect(empty.container.querySelector('.cart-drawer__full-btn')).toBeNull()
    empty.unmount()

    const filled = renderWithProbe([cartItem])
    expect(filled.container.querySelector('.cart-drawer__full-btn')).toBeTruthy()
  })
})
