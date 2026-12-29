import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../lib/types'
import { cx } from '../../lib/format'
import { fitStyle, usePhotoFit } from '../../lib/photoFit'
import { useOnWhite } from '../../lib/onWhite'
import { huntSpot } from '../../lib/contraband'
import { brandMark } from '../../lib/brand'
import { resolveStrip, type PhoneStrip, type StripTile } from '../../lib/phoneStrip'

/** A flat product photo: on white in a square, zoomed so the garment fills it, like the grid cards below. */
function Flat({ src, alt, eager }: { src: string; alt: string; eager: boolean }) {
  const shown = useOnWhite(src)
  const fit = usePhotoFit(shown)
  return (
    <span className="phone-strip__photo absolute inset-x-0 top-1/2 block aspect-square -translate-y-1/2 overflow-hidden">
      {shown && <img src={shown} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} style={fitStyle(fit)} className="absolute inset-0 h-full w-full object-contain" />}
    </span>
  )
}

function Tile({ tile, i }: { tile: StripTile; i: number }) {
  const { product, worn } = tile
  const alt = worn ? `${tile.name}, worn` : tile.name
  const look = (
    <>
      {worn
        ? <span className="phone-strip__photo absolute inset-0 block"><img src={tile.src} alt={alt} loading="eager" decoding="async" draggable={false} className="h-full w-full object-cover" /></span>
        : tile.src ? <Flat src={tile.src} alt={alt} eager />
          // A piece with no photo yet: the monogram, faint, holds its place.
          : <span aria-hidden className="phone-strip__photo absolute left-1/2 top-1/2 block h-12 w-12 -translate-x-1/2 -translate-y-1/2 opacity-20" style={brandMark('/brand/sp-monogram.svg', '#111111')} />}
      {worn && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />}
      <span {...(i === 0 ? huntSpot('home-arrivals') : {})} className={cx('absolute left-2.5 top-2.5 text-[9px] font-semibold uppercase leading-none tracking-[.22em]', worn ? 'text-white/85' : 'text-ink-400')}>{tile.label}</span>
      <span className={cx('absolute inset-x-2.5 bottom-2.5 line-clamp-2 text-[10.5px] font-semibold uppercase leading-[1.25] tracking-[.06em]', worn ? 'text-white' : 'text-black')}>{tile.name}</span>
    </>
  )
  const base = cx('phone-strip__tile relative block overflow-hidden', worn ? 'bg-ink-900' : product || tile.src ? 'bg-white' : 'bg-ink-900')
  // "Coming soon" opens nothing until its product page exists.
  if (!product) return <div style={{ '--i': i } as CSSProperties} className={base} aria-label={`${tile.label}: ${tile.name}`}>{look}</div>
  return (
    <Link to={`/shop/${product.slug}`} aria-label={`${tile.label}: ${tile.name}`} style={{ '--i': i } as CSSProperties}
      className={cx(base, 'transition-transform duration-300 active:scale-[.985]')}>{look}</Link>
  )
}

/**
 * The top of the phone home page (owner, 28 Dec 2026): a slim strip of three photos, edge to edge, about a quarter
 * of the screen tall, in place of the old heading and offer line. Featured product, model photo, new product type,
 * each opening its product page. Set in Admin > Website Control > Phone photo strip (lib/phoneStrip).
 * The tiles fade up one after another, slowly; nothing moves with reduced motion.
 */
export function PhoneHeroStrip({ strip, products }: { strip: PhoneStrip; products: Product[] | null }) {
  if (!products) return <div aria-hidden className="phone-strip grid grid-cols-3 gap-px border-b border-ink-800 bg-ink-800">{[0, 1, 2].map((i) => <div key={i} className="animate-pulse bg-ink-900" />)}</div>
  const tiles = resolveStrip(strip, products)
  if (!tiles.length) return null
  return (
    <nav aria-label="Highlights" className={cx('phone-strip grid gap-px border-b border-ink-800 bg-ink-800', tiles.length === 3 ? 'grid-cols-3' : tiles.length === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
      {tiles.map((t, i) => <Tile key={t.key} tile={t} i={i} />)}
    </nav>
  )
}
