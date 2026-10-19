import { describe, it, expect } from 'vitest'
import { buildDefaultStock, countVariantInCart, stockRemaining, isProductSoldOut } from './stock'

describe('buildDefaultStock', () => {
  it('crea stock con valores predeterminados', () => {
    const stock = buildDefaultStock()
    expect(Object.keys(stock).length).toBeGreaterThan(0)
    expect(typeof stock['betta-negro']).toBe('number')
  })
})

describe('countVariantInCart', () => {
  it('cuenta la cantidad de una variante en el carrito', () => {
    const cart = [
      { name: 'Pez Betta - Macho', price: 15000, qty: 2, variantId: 'betta-negro' },
      { name: 'Pez Betta - Hembra', price: 15000, qty: 1, variantId: 'betta-negro' },
    ]
    const result = countVariantInCart(cart, 'betta-negro')
    expect(result).toBe(3)
  })

  it('devuelve 0 cuando no hay variantId', () => {
    const result = countVariantInCart([], null)
    expect(result).toBe(0)
  })
})

describe('stockRemaining', () => {
  it('calcula el stock restante restando el carrito', () => {
    const stock = { 'betta-negro': 10 }
    const cart = [{ name: 'Pez Betta - Macho', price: 15000, qty: 2, variantId: 'betta-negro' }]
    const result = stockRemaining(stock, cart, 'betta-negro')
    expect(result).toBe(8)
  })
})

describe('isProductSoldOut', () => {
  it('devuelve true cuando todas las variantes están agotadas', () => {
    const variants = [
      { id: 'betta-negro', label: 'Negro', price: 15000, qty: 0 },
      { id: 'betta-rojo', label: 'Rojo', price: 17000, qty: 0 },
    ]
    const stock = { 'betta-negro': 0, 'betta-rojo': 0 }
    const result = isProductSoldOut(variants, stock)
    expect(result).toBe(true)
  })

  it('devuelve false cuando hay stock disponible', () => {
    const variants = [
      { id: 'betta-negro', label: 'Negro', price: 15000, qty: 5 },
    ]
    const stock = { 'betta-negro': 10 }
    const result = isProductSoldOut(variants, stock)
    expect(result).toBe(false)
  })
})