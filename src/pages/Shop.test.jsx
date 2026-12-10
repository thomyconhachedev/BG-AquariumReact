import { fireEvent, waitFor } from '@testing-library/react'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import { createFetchMock } from '../../test-support/mocks'
import Shop from './Shop'

const CATEGORIES = [
  { id: 'categoria-dulce', title: 'Peces de agua dulce' },
  { id: 'categoria-salada', title: 'Peces de agua salada' },
  { id: 'categoria-plantas', title: 'Plantas' },
  { id: 'categoria-accesorios', title: 'Accesorios' },
  { id: 'categoria-decoracion', title: 'Decoración' },
]

const BETTA = {
  id: 'betta',
  name: 'Pez Betta',
  categoryId: 'categoria-dulce',
  img: '/assets/betta.jpg',
  desc: 'Un pez de agua dulce',
  price: null,
  soldOut: false,
  variants: [
    { id: 'betta-negro', label: 'Negro', price: 15000, img: '/assets/v1.jpg', stock: 10 },
    { id: 'betta-rojo', label: 'Rojo', price: 17000, img: '/assets/v2.jpg', stock: 5 },
  ],
}

const PLANTA = {
  id: 'helecho-java',
  name: 'Helecho Java',
  categoryId: 'categoria-plantas',
  img: '/assets/p1.jpg',
  desc: 'Planta acuática',
  price: 4000,
  soldOut: false,
  variants: [{ id: 'helecho-java', label: 'Única', price: 4000, img: '/assets/p1.jpg', stock: 50 }],
}

function mockCatalog({ products = [BETTA, PLANTA], q } = {}) {
  const fetchMock = createFetchMock([
    { method: 'GET', path: '/categories/list', status: 200, body: CATEGORIES },
    {
      method: 'GET',
      path: '/products/list',
      status: 200,
      body: (call) => {
        const url = new URL(call.url, 'http://localhost')
        const term = url.searchParams.get('q')
        if (!term) return products
        const needle = term.toLowerCase()
        return products.filter(
          (p) =>
            p.name.toLowerCase().includes(needle) ||
            p.desc.toLowerCase().includes(needle) ||
            p.categoryId.toLowerCase().includes(needle)
        )
      },
    },
  ])
  globalThis.fetch = fetchMock
  return fetchMock
}

describe('Shop', () => {
  let originalFetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('muestra el catálogo completo con sidebar de categorías', async () => {
    mockCatalog()
    const { container, findByText } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    await findByText('Pez Betta')
    expect(container.querySelectorAll('.category-sidebar a').length).toBe(5)
    expect(container.querySelectorAll('.product-card').length).toBe(2)
    expect(container.querySelectorAll('.product-list-wrapper section').length).toBe(5)
  })

  it('muestra los resultados de la búsqueda (q server-side)', async () => {
    mockCatalog()
    const { container, findByText } = renderWithProviders(<Shop />, {
      initialEntries: ['/shop?q=betta'],
    })

    await findByText(/Resultados para/)
    await findByText('Pez Betta')
    expect(container.querySelectorAll('.product-card').length).toBe(1)
    expect(globalThis.fetch.wasCalled('/products/list?q=betta')).toBe(true)
  })

  it('muestra el estado vacío cuando la búsqueda no tiene coincidencias', async () => {
    mockCatalog()
    const { findByText } = renderWithProviders(<Shop />, {
      initialEntries: ['/shop?q=zzzz-no-existe'],
    })

    await findByText('No encontramos productos para tu búsqueda.')
  })

  it('abre el modal del producto al hacer clic en una tarjeta', async () => {
    mockCatalog()
    const { container, findByText } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    await findByText('Pez Betta')
    fireEvent.click(container.querySelector('.product-card'))

    expect(container.querySelector('.product-modal')).toBeTruthy()
  })

  it('cierra el modal con Escape', async () => {
    mockCatalog()
    const { container, findByText } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    await findByText('Pez Betta')
    fireEvent.click(container.querySelector('.product-card'))
    expect(container.querySelector('.product-modal')).toBeTruthy()

    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(container.querySelector('.product-modal')).toBeNull())
  })

  it('muestra un error si el catálogo no carga', async () => {
    globalThis.fetch = createFetchMock([{ method: 'GET', path: '/categories/list', networkError: true }])
    const { findByText } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    await findByText('No se pudo conectar con el servidor')
  })
})
