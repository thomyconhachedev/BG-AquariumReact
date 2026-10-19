import { describe, it, expect } from 'vitest'
import { formatPrice, computePricing, getProductKey } from './pricing'

describe('formatPrice', () => {
  it('formatea un número como precio con formato CL', () => {
    const result = formatPrice(15000)
    expect(result).toBe('$15.000')
  })

  it('formatea un precio con decimales', () => {
    const result = formatPrice(4500.5)
    expect(result).toMatch(/\$[\d.,]+/)
  })
})

describe('getProductKey', () => {
  it('extrae la clave de un nombre de producto con género', () => {
    const result = getProductKey('Pez Betta - Macho')
    expect(result).toBe('Pez Betta')
  })

  it('devuelve null para un nombre sin género', () => {
    const result = getProductKey('Pez Betta')
    expect(result).toBeNull()
  })
})

describe('computePricing', () => {
  it('calcula subtotal y descuento para un carrito con pares macho/hembra', () => {
    const cart = [
      { name: 'Pez Betta - Macho', price: 15000, qty: 1 },
      { name: 'Pez Betta - Hembra', price: 15000, qty: 1 },
    ]
    const result = computePricing(cart)
    expect(result.subtotal).toBe(30000)
    expect(result.discount).toBe(3000)
    expect(result.total).toBe(27000)
  })

  it('calcula sin descuento cuando no hay pares', () => {
    const cart = [
      { name: 'Pez Betta - Macho', price: 15000, qty: 1 },
    ]
    const result = computePricing(cart)
    expect(result.subtotal).toBe(15000)
    expect(result.discount).toBe(0)
    expect(result.total).toBe(15000)
  })

  it('maneja un carrito vacío', () => {
    const result = computePricing([])
    expect(result.subtotal).toBe(0)
    expect(result.discount).toBe(0)
    expect(result.total).toBe(0)
  })
})