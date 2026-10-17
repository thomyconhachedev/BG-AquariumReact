import { createContext, useContext, useEffect, useState } from 'react'

const CART_KEY = 'bg_cart'

function readCart() {
  try {
    const raw = sessionStorage.getItem(CART_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart] = useState([])
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setCart(readCart())
  }, [])

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_KEY, JSON.stringify(cart))
    } catch {
      /* ignore */
    }
  }, [cart])

  const addToCart = (item) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.name === item.name)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], qty: next[idx].qty + (item.qty || 1) }
        return next
      }
      return [...prev, { ...item, qty: item.qty || 1 }]
    })
    setIsOpen(true)
  }

  const changeQty = (name, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.name === name ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    )
  }

  const removeItem = (name) => {
    setCart((prev) => prev.filter((i) => i.name !== name))
  }

  const clearCart = () => setCart([])

  const getCartTotal = () => cart.reduce((sum, i) => sum + i.price * i.qty, 0)

  const getCartCount = () => cart.reduce((sum, i) => sum + i.qty, 0)

  return (
    <CartContext.Provider
      value={{
        cart,
        isOpen,
        setIsOpen,
        addToCart,
        changeQty,
        removeItem,
        clearCart,
        getCartTotal,
        getCartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart debe usarse dentro de <CartProvider>')
  }
  return ctx
}
