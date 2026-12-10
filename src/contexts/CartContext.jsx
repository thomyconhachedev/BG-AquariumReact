import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { cartApi } from '../api/cartApi'
import { computePricing } from '../utils/pricing'

// Carrito de INVITADO: se persiste en sessionStorage hasta que el usuario
// inicia sesión, momento en que se migra ítem por ítem al order-service y
// pasa a vivir en el servidor (un carrito por usuario, user_id UNIQUE).
const CART_KEY = 'bg_cart'

function readGuestCart() {
  try {
    const raw = sessionStorage.getItem(CART_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeGuestCart(items) {
  try {
    sessionStorage.setItem(CART_KEY, JSON.stringify(items))
  } catch {
    /* ignore */
  }
}

// CartResponse del order-service → item con la forma que espera la UI.
function fromServer(resp) {
  return (resp?.items ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    variantId: item.variantId,
    variantLabel: item.variantLabel,
    price: item.price,
    qty: item.qty,
    img: item.img,
  }))
}

function serverTotals(resp) {
  if (!resp) return null
  return {
    subtotal: resp.subtotal ?? 0,
    discount: resp.discount ?? 0,
    total: resp.total ?? 0,
    itemsCount: resp.itemsCount ?? 0,
  }
}

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const { user, token } = useAuth()
  const [cart, setCart] = useState([])
  const [totals, setTotals] = useState(null) // totales del servidor (null = invitado)
  const [isOpen, setIsOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const migratedFor = useRef(null)

  // Sincronización según la sesión:
  //  - logueado: se migra el carrito de invitado (una vez por usuario) y se
  //    hidrata desde GET /cart;
  //  - invitado: se hidrata desde sessionStorage.
  useEffect(() => {
    if (user && token) {
      if (migratedFor.current === user.id) return
      migratedFor.current = user.id
      setSyncing(true)
      const guest = readGuestCart()
      const run = async () => {
        if (guest.length > 0) {
          writeGuestCart([]) // se limpia ya para no duplicar en StrictMode
          for (const item of guest) {
            try {
              await cartApi.addItem(token, item)
            } catch {
              /* ítem descartado (stock/agotado): el resto se migra */
            }
          }
        }
        try {
          const resp = await cartApi.getCart(token)
          setCart(fromServer(resp))
          setTotals(serverTotals(resp))
        } catch {
          /* 401 lo maneja AuthContext vía 'bg:unauthorized' */
        } finally {
          setSyncing(false)
        }
      }
      run()
      return undefined
    }

    // Invitado (o sesión cerrada): se restaura el carrito local.
    migratedFor.current = null
    setTotals(null)
    setCart(readGuestCart())
    return undefined
  }, [user, token])

  // Los cambios del carrito de invitado se persisten en la sesión.
  useEffect(() => {
    if (!user) writeGuestCart(cart)
  }, [cart, user])

  const applyServer = (resp) => {
    setCart(fromServer(resp))
    setTotals(serverTotals(resp))
  }

  const addToCart = async (item) => {
    setIsOpen(true)
    if (user && token) {
      try {
        const resp = await cartApi.addItem(token, item)
        applyServer(resp)
        return { success: true }
      } catch (err) {
        return { success: false, error: err?.message || 'No se pudo agregar al carrito' }
      }
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.name === item.name)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], qty: next[idx].qty + (item.qty || 1) }
        return next
      }
      return [...prev, { ...item, qty: item.qty || 1 }]
    })
    return { success: true }
  }

  const changeQty = async (name, delta) => {
    if (user && token) {
      const item = cart.find((i) => i.name === name)
      if (!item) return { success: false, error: 'Ítem no encontrado' }
      const nextQty = item.qty + delta
      if (nextQty > 1000) return { success: false, error: 'Cantidad máxima alcanzada' }
      try {
        const resp =
          nextQty <= 0
            ? await cartApi.removeItem(token, item.id)
            : await cartApi.updateQty(token, item.id, nextQty)
        applyServer(resp)
        return { success: true }
      } catch (err) {
        return { success: false, error: err?.message || 'No se pudo actualizar el carrito' }
      }
    }
    setCart((prev) =>
      prev
        .map((i) => (i.name === name ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    )
    return { success: true }
  }

  const removeItem = async (name) => {
    if (user && token) {
      const item = cart.find((i) => i.name === name)
      if (!item) return { success: false, error: 'Ítem no encontrado' }
      try {
        const resp = await cartApi.removeItem(token, item.id)
        applyServer(resp)
        return { success: true }
      } catch (err) {
        return { success: false, error: err?.message || 'No se pudo eliminar el ítem' }
      }
    }
    setCart((prev) => prev.filter((i) => i.name !== name))
    return { success: true }
  }

  const clearCart = async () => {
    if (user && token) {
      try {
        const resp = await cartApi.clear(token)
        applyServer(resp)
        return { success: true }
      } catch (err) {
        return { success: false, error: err?.message || 'No se pudo vaciar el carrito' }
      }
    }
    setCart([])
    return { success: true }
  }

  const getCartTotal = () => cart.reduce((sum, i) => sum + i.price * i.qty, 0)

  const getCartCount = () => cart.reduce((sum, i) => sum + i.qty, 0)

  // Totales autoritativos del order-service cuando hay sesión; para
  // invitados se calcula localmente con la misma regla (port del backend).
  const resolvedTotals = totals ?? {
    ...computePricing(cart),
    itemsCount: getCartCount(),
  }

  return (
    <CartContext.Provider
      value={{
        cart,
        isOpen,
        setIsOpen,
        syncing,
        totals: resolvedTotals,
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
