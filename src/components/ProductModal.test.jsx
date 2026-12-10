import { render, fireEvent, waitFor } from '@testing-library/react'
import ProductModal from './productModal'
import { CartProvider, useCart } from '../contexts/CartContext'
import { AuthProvider } from '../contexts/AuthContext'
import { createSpy } from '../../test-support/mocks'

// Shape de ProductResponse: el stock vive en cada variante (catalog-service).
const product = {
  id: 'betta',
  name: 'Pez Betta',
  img: '/test.jpg',
  desc: 'Un pez betta',
  size: '7 cm',
  difficulty: 'Fácil',
  variants: [
    { id: 'betta-negro', label: 'Negro', price: 15000, img: '/test.jpg', stock: 10 },
    { id: 'betta-rojo', label: 'Rojo', price: 17000, img: '/test.jpg', stock: 10 },
  ],
}

// Los productos simples vienen del backend con una variante 'Única':
// el modal no muestra selector y usa el precio del producto.
const simpleProduct = {
  id: 'piedra',
  name: 'Piedra Decorativa',
  img: '/test.jpg',
  desc: 'Una piedra para el acuario',
  price: 5000,
  variants: [{ id: 'piedra', label: 'Única', price: 5000, img: '/test.jpg', stock: 50 }],
}

// Componente sonda que expone el carrito compartido por CartContext.
function CartProbe() {
  const { cart } = useCart()
  return (
    <div data-testid="cart-probe">
      {cart.map((item) => `${item.name}#${item.qty}`).join('|')}
    </div>
  )
}

const withStock = (target, stocks) => ({
  ...target,
  variants: target.variants.map((v) => ({ ...v, stock: stocks[v.id] ?? v.stock })),
})

const renderModal = ({ target = product, ...props } = {}) =>
  render(
    <AuthProvider>
      <CartProvider>
        <ProductModal product={target} onClose={() => {}} {...props} />
        <CartProbe />
      </CartProvider>
    </AuthProvider>
  )

describe('ProductModal', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('renderiza el nombre del producto y todas sus variantes', () => {
    const { container } = renderModal()
    expect(container.querySelector('h2').textContent).toBe('Pez Betta')
    expect(container.querySelectorAll('.product-modal__variant').length).toBe(2)
  })

  it('cierra el modal al presionar la tecla Escape (useEffect)', () => {
    const onClose = createSpy()
    renderModal({ onClose })

    fireEvent.keyDown(window, { key: 'Escape' })

    expect(onClose.callCount()).toBe(1)
  })

  it('deja de escuchar la tecla Escape al desmontarse (cleanup del useEffect)', () => {
    const onClose = createSpy()
    const { unmount } = renderModal({ onClose })

    unmount()
    fireEvent.keyDown(window, { key: 'Escape' })

    expect(onClose.wasCalled()).toBe(false)
  })

  it('cierra el modal al hacer clic en el backdrop', () => {
    const onClose = createSpy()
    const { container } = renderModal({ onClose })

    fireEvent.click(container.querySelector('.product-modal__backdrop'))

    expect(onClose.callCount()).toBe(1)
  })

  it('muestra el precio de una sola unidad por defecto (state qty=1)', () => {
    const { container } = renderModal()
    expect(container.querySelector('.product-modal__price').textContent).toBe('$15.000')
  })

  it('seleccionar género "Pareja" aplica el descuento de 10% en el precio', () => {
    const { getByText, container } = renderModal()

    fireEvent.click(getByText('Pareja (Macho + Hembra)'))

    // 15.000 * 2 unidades * 0.9 = $27.000
    expect(container.querySelector('.product-modal__price').textContent).toBe('$27.000')
  })

  it('seleccionar otra variante actualiza el precio mostrado', () => {
    const { getByText, container } = renderModal()

    fireEvent.click(getByText('Rojo'))

    expect(container.querySelector('.product-modal__price').textContent).toBe('$17.000')
  })

  it('incrementar la cantidad actualiza el state y el precio total', () => {
    const { getByLabelText, container } = renderModal()

    fireEvent.click(getByLabelText('Aumentar cantidad'))

    expect(container.querySelector('.product-modal__qty-num').textContent).toBe('2')
    expect(container.querySelector('.product-modal__price').textContent).toBe('$30.000')
  })

  it('la cantidad no puede bajar de 1 (botón disminuir deshabilitado)', () => {
    const { getByLabelText } = renderModal()
    expect(getByLabelText('Disminuir cantidad').disabled).toBe(true)
  })

  it('muestra el stock real que informa el backend', () => {
    const { container } = renderModal()
    expect(container.querySelector('.product-modal__stock').textContent).toBe('Stock: 10')
  })

  it('añade la variante seleccionada al carrito y cierra el modal', async () => {
    const onClose = createSpy()
    const { getByText, getByTestId } = renderModal({ onClose })

    fireEvent.click(getByText('Añadir al carrito'))

    await waitFor(() =>
      expect(getByTestId('cart-probe').textContent).toBe('Pez Betta (Negro) - Macho#1')
    )
    await waitFor(() => expect(onClose.callCount()).toBe(1))
  })

  it('añade dos ítems (macho y hembra) al elegir género Pareja', async () => {
    const { getByText, findByText } = renderModal()

    fireEvent.click(getByText('Pareja (Macho + Hembra)'))
    fireEvent.click(getByText('Añadir al carrito'))

    const probe = await findByText(
      (content) => content.includes('Pez Betta (Negro) - Macho') && content.includes('Hembra'),
      { selector: '[data-testid="cart-probe"]' }
    )
    expect(probe.textContent).toBe('Pez Betta (Negro) - Macho#1|Pez Betta (Negro) - Hembra#1')
  })

  it('renderiza un producto sin selector de variantes y lo añade con su variante única', async () => {
    const { container, getByText, getByTestId } = renderModal({ target: simpleProduct })

    expect(container.querySelectorAll('.product-modal__variant').length).toBe(0)
    expect(container.querySelector('.product-modal__price').textContent).toBe('$5.000')

    fireEvent.click(getByText('Añadir al carrito'))
    await waitFor(() => expect(getByTestId('cart-probe').textContent).toBe('Piedra Decorativa#1'))
  })

  it('muestra "Agotado" y deshabilita el botón cuando la variante no tiene stock', () => {
    const target = withStock(product, { 'betta-negro': 0, 'betta-rojo': 0 })
    const { container } = renderModal({ target })

    expect(container.querySelector('.product-modal__stock').textContent).toBe('Agotado')
    const addButton = container.querySelector('.product-modal__add')
    expect(addButton.textContent).toBe('Agotado')
    expect(addButton.disabled).toBe(true)
  })

  it('avisa "Solo quedan N" cuando el stock no alcanza para el género Pareja', () => {
    const target = withStock(product, { 'betta-negro': 1, 'betta-rojo': 1 })
    const { container, getByText } = renderModal({ target })

    fireEvent.click(getByText('Pareja (Macho + Hembra)'))

    expect(container.querySelector('.product-modal__stock').textContent).toBe(
      'Solo quedan 1 disponible'
    )
    expect(container.querySelector('.product-modal__add').disabled).toBe(true)
  })
})
