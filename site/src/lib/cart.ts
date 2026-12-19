/** Carrinho simples em localStorage. Checkout é simulado (projeto de portfólio). */
export type CartItem = { id: string; colorway: string; size: number; qty: number };

const KEY = 'vertice-cart';
const listeners = new Set<(items: CartItem[]) => void>();

export function getCart(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

function save(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((fn) => fn(items));
}

export function addToCart(item: Omit<CartItem, 'qty'>, qty = 1) {
  const items = getCart();
  const found = items.find((i) => i.id === item.id && i.colorway === item.colorway && i.size === item.size);
  if (found) found.qty += qty;
  else items.push({ ...item, qty });
  save(items);
}

export function removeFromCart(index: number) {
  const items = getCart();
  items.splice(index, 1);
  save(items);
}

export function setQty(index: number, qty: number) {
  const items = getCart();
  if (!items[index]) return;
  items[index].qty = Math.max(1, qty);
  save(items);
}

/** troca cor/tamanho de uma linha; se já existir uma linha igual, junta as quantidades */
export function replaceItem(index: number, next: Omit<CartItem, 'qty'>) {
  const items = getCart();
  const cur = items[index];
  if (!cur) return;
  const twin = items.findIndex((i, k) => k !== index && i.id === next.id && i.colorway === next.colorway && i.size === next.size);
  if (twin >= 0) {
    items[twin].qty = Math.min(9, items[twin].qty + cur.qty);
    items.splice(index, 1);
  } else items[index] = { ...next, qty: cur.qty };
  save(items);
}

export function clearCart() {
  save([]);
}

export const cartCount = () => getCart().reduce((n, i) => n + i.qty, 0);

export function onCartChange(fn: (items: CartItem[]) => void) {
  listeners.add(fn);
  window.addEventListener('storage', () => fn(getCart()));
  return () => listeners.delete(fn);
}
