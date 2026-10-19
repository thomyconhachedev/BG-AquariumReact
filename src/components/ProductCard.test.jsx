import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import ProductCard from './productCard'
import { StockProvider } from '../contexts/StockContext'

describe('ProductCard', () => {
  const product = {
    id: 'betta',
    name: 'Pez Betta',
    category: 'categoria-dulce',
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
    variants: [
      { id: 'betta-negro', label: 'Negro', price: 15000, img: '/test.jpg' },
    ],
  }

  it('renderiza el nombre del producto', () => {
    const { container } = render(
      <StockProvider>
        <ProductCard product={product} onOpen={() => {}} />
      </StockProvider>
    )
    const name = container.querySelector('.product-card__name')
    expect(name).toBeTruthy()
    expect(name.textContent).toBe('Pez Betta')
  })

  it('renderiza el precio del producto', () => {
    const { container } = render(
      <StockProvider>
        <ProductCard product={product} onOpen={() => {}} />
      </StockProvider>
    )
    const price = container.querySelector('.product-card__price')
    expect(price).toBeTruthy()
    expect(price.textContent).toContain('$')
  })

  it('muestra el producto disponible cuando hay stock', () => {
    const { container } = render(
      <StockProvider>
        <ProductCard product={product} onOpen={() => {}} />
      </StockProvider>
    )
    const soldOutText = container.querySelector('.product-card__soldout')
    // Con stock por defecto, el producto no está agotado
    expect(soldOutText).toBeNull()
  })

  it('muestra el precio base cuando no hay variantes', () => {
    const { container } = render(
      <StockProvider>
        <ProductCard product={{ ...product, variants: [] }} onOpen={() => {}} />
      </StockProvider>
    )
    const price = container.querySelector('.product-card__price')
    expect(price).toBeTruthy()
  })
})