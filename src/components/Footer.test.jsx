import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FooterComponent } from './footer'

describe('FooterComponent', () => {
  it('renderiza el copyright', () => {
    const { getByText } = render(<FooterComponent />)
    const copyright = getByText('© 2026 BG Aquarium. Todos los derechos reservados.')
    expect(copyright).toBeTruthy()
  })

  it('renderiza enlaces de contacto', () => {
    const { getByText } = render(<FooterComponent />)
    const emails = ['th.martinezb@duocuc.cl', 'si.verdejo@duocuc.cl', 'sa.garciahuidobro@duocuc.cl']
    emails.forEach((email) => {
      const link = getByText(email)
      expect(link).toBeTruthy()
      expect(link.getAttribute('href')).toBe(`mailto:${email}`)
    })
  })
})