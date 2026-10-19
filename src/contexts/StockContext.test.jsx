import { render, act } from '@testing-library/react'
import { StockProvider, useStock } from './StockContext'

function renderStock() {
  const captured = []
  function Probe() {
    captured.push(useStock())
    return null
  }
  render(
    <StockProvider>
      <Probe />
    </StockProvider>
  )
  return { api: () => captured[captured.length - 1] }
}

describe('StockContext', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it('inicializa el stock por defecto cuando no hay nada guardado', () => {
    const { api } = renderStock()

    expect(api().getStock('betta-negro')).toBeGreaterThan(0)
    expect(JSON.parse(sessionStorage.getItem('bg_stock'))['betta-negro']).toBeGreaterThan(0)
  })

  it('hidrata el stock guardado en sessionStorage', () => {
    sessionStorage.setItem('bg_stock', JSON.stringify({ 'betta-negro': 3 }))

    const { api } = renderStock()

    expect(api().getStock('betta-negro')).toBe(3)
  })

  it('setStock actualiza y persiste el valor de una variante', () => {
    const { api } = renderStock()

    act(() => {
      api().setStock('betta-rojo', 7)
    })

    expect(api().getStock('betta-rojo')).toBe(7)
    expect(JSON.parse(sessionStorage.getItem('bg_stock'))['betta-rojo']).toBe(7)
  })

  it('decrementStock resta y nunca baja de 0', () => {
    sessionStorage.setItem('bg_stock', JSON.stringify({ 'betta-negro': 2 }))
    const { api } = renderStock()

    act(() => {
      api().decrementStock('betta-negro', 1)
    })
    expect(api().getStock('betta-negro')).toBe(1)

    act(() => {
      api().decrementStock('betta-negro', 5)
    })
    expect(api().getStock('betta-negro')).toBe(0)
  })

  it('hasEnough indica si hay stock suficiente para la cantidad pedida', () => {
    sessionStorage.setItem('bg_stock', JSON.stringify({ 'betta-negro': 2 }))
    const { api } = renderStock()

    expect(api().hasEnough('betta-negro', 2)).toBe(true)
    expect(api().hasEnough('betta-negro', 3)).toBe(false)
  })
})
