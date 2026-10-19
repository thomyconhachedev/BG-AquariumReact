import { fireEvent } from '@testing-library/react'
import { renderWithProviders } from '../../test-support/renderWithProviders'
import Shop from './Shop'

describe('Shop', () => {
  it('muestra el catálogo completo con sidebar de categorías', () => {
    const { container } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    expect(container.querySelectorAll('.category-sidebar a').length).toBe(5)
    expect(container.querySelectorAll('.product-card').length).toBeGreaterThan(0)
  })

  it('muestra los resultados de la búsqueda', () => {
    const { container, getByText } = renderWithProviders(<Shop />, {
      initialEntries: ['/shop?q=betta'],
    })

    expect(getByText(/Resultados para/)).toBeTruthy()
    expect(container.querySelectorAll('.product-card').length).toBeGreaterThan(0)
  })

  it('muestra el estado vacío cuando la búsqueda no tiene coincidencias', () => {
    const { getByText } = renderWithProviders(<Shop />, {
      initialEntries: ['/shop?q=zzzz-no-existe'],
    })

    expect(getByText('No encontramos productos para tu búsqueda.')).toBeTruthy()
  })

  it('abre el modal del producto al hacer clic en una tarjeta', () => {
    const { container } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    fireEvent.click(container.querySelector('.product-card'))

    expect(container.querySelector('.product-modal')).toBeTruthy()
  })

  it('cierra el modal con Escape', () => {
    const { container } = renderWithProviders(<Shop />, { initialEntries: ['/shop'] })

    fireEvent.click(container.querySelector('.product-card'))
    expect(container.querySelector('.product-modal')).toBeTruthy()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(container.querySelector('.product-modal')).toBeNull()
  })
})
