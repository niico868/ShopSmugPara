/**
 * Shop categories, in the order the shop's filter buttons show them (owner, 20 Dec 2026).
 * A product's category is set on the product (Admin > Products, or SQL). Any other category
 * still shows, after these four.
 */
export const SHOP_CATEGORIES = ['Premium', 'Special drop', 'Standard', 'Essentials'] as const

/** Sorts category names into shop order: the four above first, then the rest A to Z. */
export function sortCategories(cats: string[]): string[] {
  const rank = (c: string) => {
    const i = (SHOP_CATEGORIES as readonly string[]).indexOf(c)
    return i === -1 ? SHOP_CATEGORIES.length : i
  }
  return [...cats].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}
