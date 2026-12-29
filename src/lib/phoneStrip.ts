import type { Product } from './types'
import { cardPhotos, isModelPhoto } from './modelPhoto'
import { saleEnded } from '../components/SaleTimer'

/**
 * The photo strip at the top of the phone home page (owner, 28 Dec 2026): three photos side by side, about a quarter
 * of the screen tall, each opening its product. Left to right: the featured product, a model (worn) photo, and a new
 * type of product.
 *
 * The owner changes them in SMUGPARA COMMAND > Website Control > Phone photo strip. They're kept on the settings row
 * (`settings.phone_strip`, added by supabase/2026-12-28-phone-strip.sql). Until that SQL has run, or for any slot left
 * blank, the defaults below are used.
 */
export type StripKey = 'featured' | 'model' | 'latest'

export interface StripSlot {
  /** The small word above the photo, e.g. "Featured". */
  label: string
  /** The product the photo opens (its slug). Empty: picked for you (see resolveStrip). */
  product: string
  /** A photo of your own for this slot. Empty: the product's own photo (its model photo in the middle slot). */
  image: string
  /**
   * A piece with no product page yet, e.g. "Jorts": with no product picked, the slot shows this name as a
   * "coming soon" tile (your photo if you add one) that opens nothing. Pick the product once it's live.
   */
  title: string
}

export type PhoneStrip = Record<StripKey, StripSlot>

export const STRIP_KEYS: StripKey[] = ['featured', 'model', 'latest']

export const STRIP_NAMES: Record<StripKey, string> = { featured: 'Featured product', model: 'Model photo', latest: 'New product type' }

/**
 * The owner's picks (28 Dec 2026): Sovereignty leads; the model photos come later from Higgsfield, so the middle
 * slot shows Sovereignty (Female) until then; the new product type is jorts, still being designed, so it shows as
 * coming soon.
 */
export const DEFAULT_STRIP: PhoneStrip = {
  featured: { label: 'Featured', product: 'sovereignty', image: '', title: '' },
  model: { label: 'On body', product: 'sovereignty-fm', image: '', title: '' },
  latest: { label: 'Coming soon', product: '', image: '', title: 'Jorts' },
}

/** The saved strip, with the defaults filling any slot or field that's missing. */
export function stripFrom(raw: unknown): PhoneStrip {
  const saved = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<StripKey, Partial<StripSlot>>>
  const out = {} as PhoneStrip
  for (const k of STRIP_KEYS) {
    const s = saved[k] ?? {}
    out[k] = {
      label: (typeof s.label === 'string' && s.label.trim()) || DEFAULT_STRIP[k].label,
      product: typeof s.product === 'string' ? s.product.trim() : DEFAULT_STRIP[k].product,
      image: typeof s.image === 'string' ? s.image.trim() : '',
      title: typeof s.title === 'string' ? s.title.trim() : (k in saved ? '' : DEFAULT_STRIP[k].title),
    }
  }
  return out
}

export interface StripTile {
  key: StripKey
  label: string
  /** Missing on a "coming soon" tile. */
  product?: Product
  /** The name shown under the photo. */
  name: string
  /** Empty on a "coming soon" tile with no photo yet. */
  src: string
  /** A photo of the tee being worn: shown full-bleed. Otherwise it's a flat product photo on white. */
  worn: boolean
}

/**
 * Turns the strip into three tiles for the products on sale now. A slot whose product isn't on sale (or is blank)
 * falls back: featured to the first starred product, model to the first product with a model photo, new to the
 * newest product of a type that's not already showing. No product shows twice.
 */
export function resolveStrip(strip: PhoneStrip, products: Product[]): StripTile[] {
  const live = products.filter((p) => !saleEnded(p))
  if (!live.length) return []
  const used = new Set<string>()
  const bySlug = (slug: string) => (slug ? live.find((p) => p.slug === slug && !used.has(p.id)) : undefined)
  const free = (p?: Product) => (p && !used.has(p.id) ? p : undefined)
  const firstFree = (test: (p: Product) => boolean = () => true) => live.find((p) => !used.has(p.id) && test(p))

  const pick: Record<StripKey, () => Product | undefined> = {
    featured: () => bySlug(strip.featured.product) ?? firstFree((p) => p.featured) ?? firstFree(),
    model: () => bySlug(strip.model.product) ?? firstFree((p) => cardPhotos(p).some(isModelPhoto)) ?? firstFree(),
    latest: () => {
      const shown = new Set(live.filter((p) => used.has(p.id)).map((p) => p.category))
      return bySlug(strip.latest.product) ?? free(live.find((p) => !used.has(p.id) && !shown.has(p.category))) ?? firstFree()
    },
  }

  const tiles: StripTile[] = []
  for (const key of STRIP_KEYS) {
    const slot = strip[key]
    if (!slot.product && slot.title) {
      tiles.push({ key, label: slot.label, name: slot.title, src: slot.image, worn: !!slot.image })
      continue
    }
    const product = pick[key]()
    if (!product) continue
    used.add(product.id)
    const [design, model] = cardPhotos(product)
    const own = strip[key].image
    const src = own || (key === 'model' && model) || design || product.image_url
    // A photo the owner uploads for the model slot is taken to be worn; otherwise only a "model" file counts.
    const worn = isModelPhoto(src) || (key === 'model' && !!own)
    // Don't call a flat photo "On body": until the model photo exists, that tile is a plain spotlight.
    const label = key === 'model' && !worn && strip.model.label === DEFAULT_STRIP.model.label ? 'Spotlight' : strip[key].label
    tiles.push({ key, label, product, name: product.name, src, worn })
  }
  return tiles
}
