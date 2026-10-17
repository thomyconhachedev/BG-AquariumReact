const GENDER_RE = /^(.+?) - (Macho|Hembra|Pareja)$/;

export function formatPrice(value) {
  return '$' + Number(value).toLocaleString('es-CL').replace(/,/g, '.');
}

export function getProductKey(itemName) {
  const match = GENDER_RE.exec(itemName);
  return match ? match[1] : null;
}

export function computePricing(cart) {
  let subtotal = 0;
  let discount = 0;
  const groups = {};

  cart.forEach((item) => {
    subtotal += item.price * item.qty;
    const key = getProductKey(item.name);
    if (!key) return;
    if (!groups[key]) {
      groups[key] = { price: item.price, machos: 0, hembras: 0 };
    }
    if (item.name.indexOf('- Hembra') !== -1) {
      groups[key].hembras += item.qty;
    } else {
      groups[key].machos += item.qty;
    }
  });

  Object.keys(groups).forEach((key) => {
    const group = groups[key];
    const pairs = Math.min(group.machos, group.hembras);
    if (pairs > 0) {
      discount += pairs * group.price * 2 * 0.1;
    }
  });

  discount = Math.round(discount);
  return {
    subtotal,
    discount,
    total: subtotal - discount,
  };
}
