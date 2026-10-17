export const DEFAULT_VARIANT_IDS = [
  'betta-negro', 'betta-rojo', 'betta-azul', 'betta-blanco',
  'globo-moteado', 'globo-fahaka', 'globo-figura8',
  'telescopio-negro', 'telescopio-rojo', 'telescopio-bicolor',
  'tetra-neon', 'tetra-rojo', 'tetra-verde',
  'corydora-plateado', 'corydora-bronce', 'corydora-naranjo',
  'guppy-rojot', 'guppy-cobral', 'guppy-azulm',
  'payaso-naranja', 'payaso-negro',
  'mandarin-azul', 'mandarin-verde', 'mandarin-naranja',
];

export function buildDefaultStock() {
  const stock = {};
  DEFAULT_VARIANT_IDS.forEach((id) => {
    stock[id] = 10 + Math.floor(Math.random() * 11);
  });
  return stock;
}

export function countVariantInCart(cart, variantId) {
  if (!variantId) return 0;
  return cart.reduce((total, item) => (item.variantId === variantId ? total + item.qty : total), 0);
}

export function stockRemaining(stock, cart, variantId) {
  const unit = typeof stock[variantId] === 'number' ? stock[variantId] : 0;
  return unit - countVariantInCart(cart, variantId);
}

export function isProductSoldOut(variants, stock) {
  if (!variants || variants.length === 0) return false;
  return variants.every((variant) => (stock[variant.id] ?? 0) <= 0);
}
