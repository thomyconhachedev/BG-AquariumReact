import { render, fireEvent } from '@testing-library/react'
import CategorySidebar from './categorySidebar'

const CATEGORIES = [
  { id: 'cat-a', title: 'Categoría A' },
  { id: 'cat-b', title: 'Categoría B' },
]

function renderSidebar() {
  return render(
    <div>
      <CategorySidebar categories={CATEGORIES} />
      <section id="cat-a" />
      <section id="cat-b" />
    </div>
  )
}

describe('CategorySidebar', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  })

  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  })

  it('renderiza todas las categorías como enlaces con su hash', () => {
    const { container } = renderSidebar()
    const links = container.querySelectorAll('.category-sidebar a')

    expect(links.length).toBe(2)
    expect(links[0].getAttribute('href')).toBe('#cat-a')
    expect(links[0].textContent).toBe('Categoría A')
    expect(links[1].getAttribute('href')).toBe('#cat-b')
  })

  it('marca como activa la categoría visible al inicio', () => {
    const { container } = renderSidebar()
    const first = document.getElementById('cat-a')
    const second = document.getElementById('cat-b')
    Object.defineProperty(first, 'offsetTop', { configurable: true, value: 0 })
    Object.defineProperty(second, 'offsetTop', { configurable: true, value: 300 })
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })

    fireEvent.scroll(window)

    const links = container.querySelectorAll('.category-sidebar a')
    expect(links[0].className).toBe('active')
  })

  it('actualiza la categoría activa al hacer scroll', () => {
    const { container } = renderSidebar()
    const first = document.getElementById('cat-a')
    const second = document.getElementById('cat-b')
    Object.defineProperty(first, 'offsetTop', { configurable: true, value: 0 })
    Object.defineProperty(second, 'offsetTop', { configurable: true, value: 300 })

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 250 })
    fireEvent.scroll(window)

    const links = container.querySelectorAll('.category-sidebar a')
    expect(links[1].className).toBe('active')
  })
})
