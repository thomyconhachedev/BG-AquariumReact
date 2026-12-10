// Helpers puros sobre el carrito y el stock. El stock ya NO se genera ni
// se persiste en el navegador: lo informa catalog-service por variante
// (VariantResponse.stock) y lo consume el modal con stockRemaining().

export function countVariantInCart(cart, variantId) {
  if (!variantId) return 0;
  return cart.reduce((total, item) => (item.variantId === variantId ? total + item.qty : total), 0);
}

// Stock restante = stock del backend − cantidad ya en el carrito.
export function stockRemaining(stock, cart, variantId) {
  const unit = typeof stock[variantId] === 'number' ? stock[variantId] : 0;
  return unit - countVariantInCart(cart, variantId);
}

export function isProductSoldOut(variants, stock) {
  if (!variants || variants.length === 0) return false;
  return variants.every((variant) => (stock[variant.id] ?? 0) <= 0);
}
