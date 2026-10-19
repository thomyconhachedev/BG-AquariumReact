import { render } from '@testing-library/react'
import App from './App'

describe('App', () => {
  const originalScrollTo = window.scrollTo

  beforeEach(() => {
    window.scrollTo = () => {}
    localStorage.clear()
    sessionStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(() => {
    window.scrollTo = originalScrollTo
    localStorage.clear()
    sessionStorage.clear()
    document.title = 'BG Aquarium'
    window.history.replaceState(null, '', '/')
  })

  it('monta la aplicación con todos los providers y renderiza el layout y Home', () => {
    const { container } = render(<App />)

    expect(container.querySelector('.nav-logo')).toBeTruthy()
    expect(container.querySelector('.footer')).toBeTruthy()
    expect(container.querySelector('.hero')).toBeTruthy()
    expect(container.querySelector('.category-card')).toBeTruthy()
  })
})
