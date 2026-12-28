import type { Product, ProductVariant } from './types'
import { gaItem, track } from './analytics'
import { uid } from './format'
import { useCart } from '../store/cart'

/** Puts a shop product in the bag, written the same way as the product page does it. */
export function addProductToBag(p: Product, pick: { variant: ProductVariant | null; color: string; size: string; qty?: number }) {
  const qty = pick.qty ?? 1
  const look = pick.variant ? `${pick.variant.style} · ${pick.variant.color}` : pick.color
  useCart.getState().add({ id: uid(), kind: 'catalog', product_id: p.id, name: p.name, color: look, size: pick.size, qty, unit_price: p.price, image_url: pick.variant?.images[0] ?? p.image_url })
  track('add_to_cart', { currency: 'TTD', value: p.price * qty, items: [gaItem({ id: p.slug, name: p.name, price: p.price, qty, variant: `${look} · ${pick.size}`, category: p.category })] })
}
