import { useState, type ImgHTMLAttributes } from 'react'
import { currentPhoto, useOnWhite } from '../lib/onWhite'

/**
 * The shop's own photos (public/products) also come as small WebP copies, 400 and 800 pixels wide, in
 * public/products/w400 and w800 (audit ticket 15). Those are all shot on white, so they skip the in-browser
 * repaint and show at once, at a fraction of the size. A photo with no copy (a new upload) falls back to the original.
 */
const LOCAL = /^(?:https?:\/\/[^/]+)?\/products\/([^/?#]+)\.(?:jpe?g|png)(?:[?#].*)?$/i

/** The phone-sized copies of one of the shop's own photos, or null for any other photo. */
export function photoSizes(src?: string | null): { src: string; small: string; srcSet: string } | null {
  const m = src ? currentPhoto(src).match(LOCAL) : null
  if (!m || m[1].startsWith('character-')) return null
  return { src: `/products/w800/${m[1]}.webp`, small: `/products/w400/${m[1]}.webp`, srcSet: `/products/w400/${m[1]}.webp 400w, /products/w800/${m[1]}.webp 800w` }
}

/** A product photo, always on white: a photo shot on black gets its backdrop repainted (see lib/onWhite). */
export function ProductImg({ src, sizes, ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string | null }) {
  const small = photoSizes(src)
  const [failed, setFailed] = useState(false)
  if (small && !failed) {
    return <img src={small.src} srcSet={small.srcSet} sizes={sizes ?? '(min-width: 1024px) 25vw, 50vw'} decoding="async" onError={() => setFailed(true)} {...rest} />
  }
  return <Repainted src={src} sizes={sizes} {...rest} />
}

function Repainted({ src, ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string | null }) {
  const shown = useOnWhite(src)
  return shown ? <img src={shown} {...rest} /> : <span aria-hidden className={rest.className} />
}
