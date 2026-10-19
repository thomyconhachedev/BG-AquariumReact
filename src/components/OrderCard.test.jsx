import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { OrderCard } from './orderCard'

describe('OrderCard', () => {
  const order = {
    number: 123,
    date: '2024-01-15',
    emailUsuario: 'usuario@test.com',
    direccion: 'Calle Falsa 123',
    telefono: '123456789',
    items: [{ name: 'Producto A', qty: 2 }],
    total: 50000,
    discount: 5000,
    status: 'En proceso',
    tracking: 'TRK123456',
  }

  it('renderiza el número de pedido', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const number = container.querySelector('.account-order__number')
    expect(number).toBeTruthy()
    expect(number.textContent).toContain('Pedido #123')
  })

  it('renderiza la fecha del pedido', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const date = container.querySelector('.account-order__date')
    expect(date).toBeTruthy()
    expect(date.textContent).toBe('2024-01-15')
  })

  it('muestra información de usuario cuando showUser es true', () => {
    const { container } = render(<OrderCard order={order} showUser={true} />)
    const user = container.querySelector('.account-order__user')
    expect(user).toBeTruthy()
    expect(user.textContent).toContain('usuario@test.com')
  })

  it('no muestra información de usuario cuando showUser es false', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const user = container.querySelector('.account-order__user')
    expect(user).not.toBeTruthy()
  })

  it('muestra dirección y teléfono del envío', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const envio = container.querySelector('.account-order__envio')
    expect(envio).toBeTruthy()
    expect(envio.textContent).toContain('Calle Falsa 123')
  })

  it('muestra el teléfono si está presente', () => {
    const orderWithPhone = { ...order, telefono: '987654321' }
    const { container } = render(<OrderCard order={orderWithPhone} showUser={false} />)
    const envio = container.querySelector('.account-order__envio')
    expect(envio).toBeTruthy()
    expect(envio.textContent).toContain('Tel: 987654321')
  })

  it('muestra el resumen de items', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const items = container.querySelector('.account-order__detail p:last-of-type')
    expect(items).toBeTruthy()
    expect(items.textContent).toContain('Producto A x2')
  })

  it('muestra el total formateado', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const total = container.querySelector('.account-order__total')
    expect(total).toBeTruthy()
    expect(total.textContent).toBe('$50.000')
  })

  it('muestra el descuento si aplica', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const discount = container.querySelector('.account-order__discount')
    expect(discount).toBeTruthy()
    expect(discount.textContent).toContain('Descuento pareja')
  })

  it('muestra el estado del pedido', () => {
    const { container } = render(<OrderCard order={order} showUser={false} />)
    const status = container.querySelector('.account-order__status')
    expect(status).toBeTruthy()
    expect(status.textContent).toBe('En proceso')
  })
})