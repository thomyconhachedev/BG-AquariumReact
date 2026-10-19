import { render, act } from '@testing-library/react'
import { OrdersProvider, useOrders } from './OrdersContext'
import { createStorageMock } from '../../test-support/mocks'

function renderOrders() {
  const captured = []
  function Probe() {
    captured.push(useOrders())
    return null
  }
  render(
    <OrdersProvider>
      <Probe />
    </OrdersProvider>
  )
  return { api: () => captured[captured.length - 1] }
}

describe('OrdersContext', () => {
  let originalDescriptor

  beforeEach(() => {
    originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: createStorageMock(),
    })
  })

  afterEach(() => {
    if (originalDescriptor) {
      Object.defineProperty(window, 'localStorage', originalDescriptor)
    } else {
      delete window.localStorage
    }
  })

  it('addOrder registra el pedido, lo persiste y retorna éxito', () => {
    const { api } = renderOrders()
    let result

    act(() => {
      result = api().addOrder({ number: 1, emailUsuario: 'a@test.com', total: 100 })
    })

    expect(result.success).toBe(true)
    expect(JSON.parse(window.localStorage.getItem('bg_orders')).length).toBe(1)
  })

  it('addOrder antepone el pedido más nuevo', () => {
    const { api } = renderOrders()

    act(() => {
      api().addOrder({ number: 1 })
    })
    act(() => {
      api().addOrder({ number: 2 })
    })

    expect(api().orders.length).toBe(2)
    expect(api().orders[0].number).toBe(2)
  })

  it('getOrdersByEmail filtra por correo y getAllOrders devuelve todos', () => {
    const { api } = renderOrders()

    act(() => {
      api().addOrder({ number: 1, emailUsuario: 'a@test.com' })
      api().addOrder({ number: 2, emailUsuario: 'b@test.com' })
    })

    expect(api().getOrdersByEmail('a@test.com').length).toBe(1)
    expect(api().getOrdersByEmail('a@test.com')[0].number).toBe(1)
    expect(api().getAllOrders().length).toBe(2)
  })

  it('hidrata los pedidos guardados al montar', () => {
    window.localStorage.setItem('bg_orders', JSON.stringify([{ number: 5 }]))

    const { api } = renderOrders()

    expect(api().orders.length).toBe(1)
    expect(api().orders[0].number).toBe(5)
  })

  it('retorna error si no se puede persistir el pedido', () => {
    const failing = createStorageMock()
    failing.setItem = () => {
      throw new Error('quota')
    }
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: failing,
    })

    const { api } = renderOrders()
    let result

    act(() => {
      result = api().addOrder({ number: 1 })
    })

    expect(result.success).toBe(false)
    expect(result.error).toBeTruthy()
  })
})
