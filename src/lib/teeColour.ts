import type { Product } from './types'

/**
 * Groups products by the colour of the tee in their main photo (the first entry in `colors`), so the shop and the
 * homepage show all the black tees together, then the white ones, and so on.
 */
export const COLOUR_ORDER = ['Black', 'White', 'Grey', 'Cream', 'Navy', 'Colour'] as const
export type TeeColour = (typeof COLOUR_ORDER)[number]

export function teeColour(p: Pick<Product, 'colors'>): TeeColour {
  const hex = (p.colors?.[0] ?? '').replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(hex)) return 'Colour'
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const light = (max + min) / 2
  const sat = max - min
  if (sat < 24) return light < 45 ? 'Black' : light > 235 ? 'White' : 'Grey'
  if (light > 200 && r >= b) return 'Cream'
  if (b > r && light < 90) return 'Navy'
  return 'Colour'
}

/** Swatch for a group heading. */
export const COLOUR_SWATCH: Record<TeeColour, string> = {
  Black: '#111111', White: '#FFFFFF', Grey: '#8a8a8a', Cream: '#EFE6D2', Navy: '#1F2A44', Colour: 'conic-gradient(#F34949, #f6b21a, #4F7FC0, #F34949)',
}

/** The products in colour order, keeping their original order inside each colour. */
export function byColour<T extends Pick<Product, 'colors'>>(list: T[]): { colour: TeeColour; items: T[] }[] {
  const groups = new Map<TeeColour, T[]>()
  for (const p of list) {
    const c = teeColour(p)
    groups.set(c, [...(groups.get(c) ?? []), p])
  }
  return COLOUR_ORDER.filter((c) => groups.has(c)).map((colour) => ({ colour, items: groups.get(colour)! }))
}
