import { render } from '@testing-library/react'
import ProductCard from './productCard'

describe('ProductCard', () => {
  // Shape de ProductResponse del catalog-service: variants con stock real
  // y flag soldOut calculado por el backend.
  const product = {
    id: 'betta',
    name: 'Pez Betta',
    categoryId: 'categoria-dulce',
    img: '/test.jpg',
    desc: 'Un pez betta',
    size: '7 cm',
    difficulty: 'Fácil',
    temp: '24-28°C',
    origin: 'Sudeste Asiático',
    ph: '6.0-7.5',
    food: 'Escamas',
    compat: 'Pacífico',
    avail: 'En stock',
    price: null,
    soldOut: false,
    variants: [
      { id: 'betta-negro', label: 'Negro', price: 15000, img: '/test.jpg', stock: 10 },
      { id: 'betta-rojo', label: 'Rojo', price: 17000, img: '/test.jpg', stock: 5 },
    ],
  }

  it('renderiza el nombre del producto', () => {
    const { container } = render(<ProductCard product={product} onOpen={() => {}} />)
    const name = container.querySelector('.product-card__name')
    expect(name).toBeTruthy()
    expect(name.textContent).toBe('Pez Betta')
  })

  it('renderiza el precio "Desde" con la variante más barata', () => {
    const { container } = render(<ProductCard product={product} onOpen={() => {}} />)
    const price = container.querySelector('.product-card__price')
    expect(price).toBeTruthy()
    expect(price.textContent).toBe('Desde $15.000')
  })

  it('muestra el producto disponible cuando el backend no lo marca agotado', () => {
    const { container } = render(<ProductCard product={product} onOpen={() => {}} />)
    expect(container.querySelector('.product-card__soldout')).toBeNull()
  })

  it('muestra "Agotado" cuando soldOut viene en true del backend', () => {
    const { container } = render(
      <ProductCard product={{ ...product, soldOut: true }} onOpen={() => {}} />
    )
    expect(container.querySelector('.product-card__soldout').textContent).toBe('Agotado')
  })

  it('muestra el precio base cuando no hay variantes', () => {
    const { container } = render(
      <ProductCard
        product={{ ...product, variants: [], price: 8000, soldOut: false }}
        onOpen={() => {}}
      />
    )
    const price = container.querySelector('.product-card__price')
    expect(price).toBeTruthy()
    expect(price.textContent).toBe('$8.000')
  })
})
