import type { Product } from './types'

/**
 * Phone product cards show the design photo first and, when there is one, a photo of the tee being worn on a swipe
 * (owner, 28 Dec 2026). A photo counts as the model photo when its file name has "model" in it, e.g.
 * /products/sovereignty-model.jpg added as one of the product's extra photos. Until a product has one, its card
 * shows the design photo alone, with no swipe.
 */
const MODEL = /(^|[/_-])model([._-]|$)/i

export const isModelPhoto = (url?: string | null) => !!url && MODEL.test(url.split(/[?#]/)[0].split('/').pop() ?? '')

/** The photos a phone card shows: the design photo, then the model photo if the product has one. */
export function cardPhotos(p: Product): string[] {
  const all = [p.image_url, ...(p.images ?? []), ...(p.variants ?? []).flatMap((v) => v.images)].filter(Boolean)
  const design = all.find((u) => !isModelPhoto(u))
  const model = all.find(isModelPhoto)
  return [design, model].filter((u): u is string => !!u)
}
