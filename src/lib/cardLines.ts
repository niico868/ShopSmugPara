import type { Product } from './types'

/**
 * The two short lines under a product's name on its card (fit, then weight or availability).
 * Set per product here; any product not listed shows its category and how many looks it comes in.
 */
/** "1 colour", "3 colours". */
const colours = (n: number) => `${n} colour${n === 1 ? '' : 's'}`

const LINES: Record<string, (p: Product) => [string, string]> = {
  sovereignty: () => ['Oversized Tee', 'Ultra Heavyweight'],
  'sovereignty-fm': () => ['Cropped Tee', 'Ultra Heavyweight'],
  '11-11-frtb': (p) => ['Oversized Tee', `Limited Availability · ${p.variants?.length || 6} looks`],
  'mj-survivor': () => ['Oversized Tee', 'Heavyweight Cotton'],
  'air-drip-v2': () => ['Regular Fit Tee', 'Heavyweight Cotton'],
  'hellfire-halo': (p) => ['Regular Fit Tee', `Heavyweight Cotton · ${colours(p.variants?.length || 3)}`],
  'board-brothers-v1': () => ['Oversized Tee', 'Heavyweight Cotton'],
  'legends-never-die': () => ['Premium Oversized Tee', 'Heavyweight Cotton'],
  'smugglers-crewneck': () => ['Crewneck Sweater', 'Heavyweight Cotton'],
  'plata-o-plomo': () => ['Regular Fit Tee', 'Heavyweight Cotton'],
  'bonnie-and-clyde': (p) => ['Regular Fit Tee', `Heavyweight Cotton · ${colours(p.variants?.length || 2)}`],
  'rough-seas': () => ['Regular Fit Tee', 'Limited Dip-Dye'],
  'dead-run': (p) => ['Regular Fit Tee', `Heavyweight Cotton · ${colours(p.variants?.length || 2)}`],
  'sp-essential': (p) => ['Regular or Oversized', colours(p.colors.length || 3)],
  'smugglers-essential': (p) => ['Regular or Oversized', colours(p.colors.length || 4)],
}

export function cardLines(p: Product): string[] {
  const set = LINES[p.slug]
  if (set) return set(p)
  const looks = p.variants?.length ?? 0
  return [p.category, looks > 1 ? `${looks} looks` : ''].filter(Boolean)
}
