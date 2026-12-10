import { render, act } from '@testing-library/react'
import { OrdersProvider, useOrders } from './OrdersContext'
import { AuthProvider } from './AuthContext'
import { createFetchMock, makeSession } from '../../test-support/mocks'

// OrdersContext depende de AuthProvider: el historial se carga con
// GET /orders (JWT) y el checkout con POST /orders contra order-service.
function renderOrders() {
  const captured = []
  function Probe() {
    captured.push(useOrders())
    return null
  }
  render(
    <AuthProvider>
      <OrdersProvider>
        <Probe />
      </OrdersProvider>
    </AuthProvider>
  )
  return { api: () => captured[captured.length - 1] }
}

const ORDER = {
  id: 1,
  number: 'ORD-2026-00001',
  tracking: 'BGA-9F3K2X',
  status: 'pendiente',
  subtotal: 30000,
  discount: 3000,
  total: 27000,
  itemsCount: 2,
  emailUsuario: 'ana@test.com',
  items: [{ name: 'Pez Betta (Negro) - Macho', qty: 1, price: 15000 }],
}

describe('OrdersContext con fetch mockeado (order-service)', () => {
  let originalFetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
    localStorage.clear()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    localStorage.clear()
    sessionStorage.clear()
  })

  function seedSession(session = { nombre: 'Ana', email: 'ana@test.com', rol: 'usuario' }) {
    localStorage.setItem('sesionActiva', JSON.stringify(makeSession(session)))
  }

  it('carga el historial con GET /orders al montar (solo los del usuario)', async () => {
    seedSession()
    globalThis.fetch = createFetchMock([
      { method: 'GET', path: '/orders/mine', status: 200, body: [ORDER] },
    ])
    const { api } = renderOrders()

    await act(async () => {})

    expect(api().orders.length).toBe(1)
    expect(api().orders[0].number).toBe('ORD-2026-00001')
    expect(globalThis.fetch.wasCalled('/orders/mine')).toBe(true)
  })

  it('addOrder crea el pedido con POST /orders y lo antepone al historial', async () => {
    seedSession()
    globalThis.fetch = createFetchMock([
      { method: 'POST', path: '/orders/checkout', status: 201, body: ORDER },
    ])
    const { api } = renderOrders()
    await act(async () => {})

    let result
    await act(async () => {
      result = await api().addOrder({
        nombre: 'Ana Pérez',
        email: 'ana@test.com',
        direccion: 'Calle 1, 123',
        telefono: '999',
      })
    })

    expect(result.success).toBe(true)
    expect(result.order.number).toBe('ORD-2026-00001')
    expect(api().orders[0].number).toBe('ORD-2026-00001')
    const call = globalThis.fetch.callsTo('/orders/checkout').find((c) => c.method === 'POST')
    expect(call).toBeTruthy()
    expect(call.body.direccion).toBe('Calle 1, 123')
  })

  it('addOrder devuelve el error del backend (p. ej. 409 de stock)', async () => {
    seedSession()
    globalThis.fetch = createFetchMock([
      {
        method: 'POST',
        path: '/orders/checkout',
        status: 409,
        body: {
          status: 409,
          error: 'Conflict',
          message: 'No hay stock suficiente',
          details: { conflicts: [{ variantId: 'betta-negro', requested: 5, available: 1 }] },
        },
      },
    ])
    const { api } = renderOrders()
    await act(async () => {})

    let result
    await act(async () => {
      result = await api().addOrder({ nombre: 'Ana' })
    })

    expect(result.success).toBe(false)
    expect(result.status).toBe(409)
    expect(result.details.conflicts[0].available).toBe(1)
    expect(result.error).toBeTruthy()
  })

  it('addOrder falla sin sesión activa', async () => {
    globalThis.fetch = createFetchMock([])
    const { api } = renderOrders()
    await act(async () => {})

    let result
    await act(async () => {
      result = await api().addOrder({ nombre: 'Ana' })
    })

    expect(result.success).toBe(false)
    expect(globalThis.fetch.calls.length).toBe(0)
  })

  it('getAllOrders pide todos los pedidos con GET /admin/orders (admin)', async () => {
    seedSession({ nombre: 'Admin', email: 'admin@test.com', rol: 'ADMIN' })
    globalThis.fetch = createFetchMock([
      { method: 'GET', path: '/admin/orders/list', status: 200, body: [ORDER, { ...ORDER, id: 2 }] },
    ])
    const { api } = renderOrders()
    await act(async () => {})

    let result
    await act(async () => {
      result = await api().getAllOrders()
    })

    expect(result.success).toBe(true)
    expect(result.orders.length).toBe(2)
    expect(globalThis.fetch.wasCalled('/admin/orders/list')).toBe(true)
  })

  it('sin sesión no carga pedidos ni hace llamadas', async () => {
    globalThis.fetch = createFetchMock([])
    const { api } = renderOrders()

    await act(async () => {})

    expect(api().orders.length).toBe(0)
    expect(globalThis.fetch.calls.length).toBe(0)
  })
})
