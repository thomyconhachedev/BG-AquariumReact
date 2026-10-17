import { createContext, useContext, useEffect, useState } from 'react'
import { buildDefaultStock } from '../utils/stock'

const STOCK_KEY = 'bg_stock'

function readStock() {
  try {
    const raw = sessionStorage.getItem(STOCK_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  const initial = buildDefaultStock()
  try {
    sessionStorage.setItem(STOCK_KEY, JSON.stringify(initial))
  } catch {
    /* ignore */
  }
  return initial
}

const StockContext = createContext(null)

export function StockProvider({ children }) {
  const [stock, setStockState] = useState({})

  useEffect(() => {
    setStockState(readStock())
  }, [])

  const persist = (next) => {
    setStockState(next)
    try {
      sessionStorage.setItem(STOCK_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const getStock = (variantId) => stock[variantId] ?? 0

  const setStock = (variantId, value) => {
    persist({ ...readStock(), [variantId]: value })
  }

  const decrementStock = (variantId, qty) => {
    const current = readStock()
    const nextQty = Math.max(0, (current[variantId] ?? 0) - qty)
    persist({ ...current, [variantId]: nextQty })
  }

  const hasEnough = (variantId, qty) => (stock[variantId] ?? 0) >= qty

  return (
    <StockContext.Provider value={{ stock, getStock, setStock, decrementStock, hasEnough }}>
      {children}
    </StockContext.Provider>
  )
}

export function useStock() {
  const ctx = useContext(StockContext)
  if (!ctx) {
    throw new Error('useStock debe usarse dentro de <StockProvider>')
  }
  return ctx
}
