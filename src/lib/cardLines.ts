import type { Product } from './types'

/**
 * The two short lines under a product's name on its card (fit, then weight or availability).
 * Set per product here; any product not listed shows its category and how many looks it comes in.
 */
const LINES: Record<string, (p: Product) => [string, string]> = {
  sovereignty: () => ['Oversized Tee', 'Ultra Heavyweight'],
  'sovereignty-fm': () => ['Cropped Tee', 'Ultra Heavyweight'],
  '11-11-frtb': (p) => ['Oversized Tee', `Limited Availability · ${p.variants?.length || 6} looks`],
  'mj-survivor': () => ['Oversized Tee', 'Christmas Cargo'],
  'air-drip-v2': () => ['Regular Fit Tee', 'Christmas Cargo'],
  'hellfire-halo': (p) => ['Regular Fit Tee', `Christmas Cargo · ${p.variants?.length || 3} colours`],
  'board-brothers-v1': () => ['Oversized Tee', 'Christmas Cargo'],
  'legends-never-die': () => ['Premium Oversized Tee', 'Christmas Cargo'],
  'smugglers-crewneck': () => ['Crewneck Sweater', 'Christmas Cargo'],
  'plata-o-plomo': () => ['Regular Fit Tee', 'Christmas Cargo'],
  'bonnie-and-clyde': (p) => ['Regular Fit Tee', `Christmas Cargo · ${p.variants?.length || 2} colours`],
  'rough-seas': () => ['Regular Fit Tee', 'Limited Dip-Dye'],
  'dead-run': (p) => ['Regular Fit Tee', `Christmas Cargo · ${p.variants?.length || 2} colours`],
  'sp-essential': (p) => ['Regular or Oversized', `${p.colors.length || 3} colours`],
  'smugglers-essential': (p) => ['Regular or Oversized', `${p.colors.length || 4} colours`],
}

export function cardLines(p: Product): string[] {
  const set = LINES[p.slug]
  if (set) return set(p)
  const looks = p.variants?.length ?? 0
  return [p.category, looks > 1 ? `${looks} looks` : ''].filter(Boolean)
}
