import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { NavBarComponent } from './navBar'
import { BrowserRouter } from 'react-router-dom'
import { CartProvider } from '../contexts/CartContext'
import { AuthProvider } from '../contexts/AuthContext'

describe('NavBarComponent', () => {
  it('renderiza el logo de BG Aquarium', () => {
    const { container } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavBarComponent />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )
    const logo = container.querySelector('.nav-logo')
    expect(logo).toBeTruthy()
    expect(logo.textContent).toBe('BG Aquarium')
  })

  it('muestra enlaces de navegación', () => {
    const { container } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavBarComponent />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )
    const links = container.querySelectorAll('a, link')
    expect(links.length).toBeGreaterThan(0)
  })

  it('muestra el botón de carrito con badge', () => {
    const { container } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavBarComponent />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )
    const cartIcon = container.querySelector('.cart-icon')
    expect(cartIcon).toBeTruthy()
  })

  it('muestra el formulario de búsqueda', () => {
    const { container } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavBarComponent />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )
    const searchForm = container.querySelector('.search-box')
    expect(searchForm).toBeTruthy()
  })

  it('renderiza input de búsqueda con placeholder', () => {
    const { getByPlaceholderText } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavBarComponent />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )
    const input = getByPlaceholderText('Buscar...')
    expect(input).toBeTruthy()
  })

  it('renderiza botón de búsqueda', () => {
    const { getByRole } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <NavBarComponent />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )
    const button = getByRole('button', { name: /buscar/i })
    expect(button).toBeTruthy()
  })
})