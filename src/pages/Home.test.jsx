import { renderWithProviders } from '../../test-support/renderWithProviders'
import Home from './Home'

describe('Home', () => {
  it('renderiza el hero con el título y el CTA a la tienda', () => {
    const { container } = renderWithProviders(<Home />)

    expect(container.querySelector('h1').textContent).toBe('BG Aquarium')
    expect(container.querySelector('.hero-cta').textContent).toBe('Explorar la tienda')
  })

  it('renderiza las secciones principales', () => {
    const { getByText } = renderWithProviders(<Home />)

    expect(getByText('Nuestra variedad')).toBeTruthy()
    expect(getByText('¿Por qué elegirnos?')).toBeTruthy()
    expect(getByText('Nosotros')).toBeTruthy()
    expect(getByText('Lo que dicen nuestros clientes')).toBeTruthy()
  })

  it('muestra las tarjetas de categoría, ventajas, estadísticas y testimonios', () => {
    const { container } = renderWithProviders(<Home />)

    expect(container.querySelectorAll('.category-card').length).toBe(4)
    expect(container.querySelectorAll('.feature-card').length).toBe(4)
    expect(container.querySelectorAll('.about__stat').length).toBe(3)
    expect(container.querySelectorAll('.testimonial-card').length).toBe(3)
  })
})
