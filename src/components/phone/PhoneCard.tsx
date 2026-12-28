import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import type { Product } from '../../lib/types'
import { cx, money } from '../../lib/format'
import { cardLines } from '../../lib/cardLines'
import { cardPhotos } from '../../lib/modelPhoto'
import { fitStyle, usePhotoFit } from '../../lib/photoFit'
import { useOnWhite } from '../../lib/onWhite'
import { CautionTape, isArchivedDrop } from '../CautionTape'
import { shortLeft, useSaleLeft } from '../SaleTimer'

/** One photo in a card: on white, zoomed so the garment fills the square (same as the computer cards). */
function Shot({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  const shown = useOnWhite(src)
  const fit = usePhotoFit(shown)
  return (
    <div className="relative aspect-square w-full shrink-0 snap-center overflow-hidden bg-white">
      {shown && <img src={shown} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} style={fitStyle(fit)} className="absolute inset-0 h-full w-full object-contain" />}
    </div>
  )
}

/**
 * The phone product card (owner, 28 Dec 2026, after BAAD Clothing): the product is the card. Design photo first,
 * the worn (model) photo on a swipe when there is one, and an Add button that opens the size sheet without
 * leaving the grid. Tapping the photo or name opens the full product page.
 */
export function PhoneCard({ product, onAdd, eager }: { product: Product; onAdd: (p: Product) => void; eager?: boolean }) {
  const photos = cardPhotos(product)
  const [at, setAt] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const left = useSaleLeft(product.sale_ends_at)
  const closed = left === 0
  const lines = cardLines(product)
  const onScroll = () => {
    const el = strip.current
    if (el) setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
  }
  return (
    <article className="flex flex-col">
      <div className="relative">
        <Link to={`/shop/${product.slug}`} aria-label={product.name} className="block border border-ink-800 bg-white">
          <div ref={strip} onScroll={photos.length > 1 ? onScroll : undefined} className={cx('flex', photos.length > 1 && 'no-scrollbar snap-x snap-mandatory overflow-x-auto overscroll-x-contain')}>
            {photos.map((src, i) => <Shot key={src} src={src} alt={i === 0 ? product.name : `${product.name}, worn`} eager={eager && i === 0} />)}
          </div>
        </Link>
        {isArchivedDrop(product) && <CautionTape />}
        {left !== null && (
          <span className={cx('pointer-events-none absolute left-1.5 top-1.5 z-20 max-w-[calc(100%-.75rem)] px-1.5 py-0.5 text-[10px] font-bold uppercase leading-tight tracking-wide', closed ? 'bg-ink-800 text-ink-400' : 'bg-black text-white')}>
            {closed ? 'Drop closed' : `Limited · ${shortLeft(left)} left`}
          </span>
        )}
        {photos.length > 1 && (
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
            {photos.map((_, i) => <span key={i} className={cx('h-1.5 rounded-full transition-all duration-300', i === at ? 'w-4 bg-black' : 'w-1.5 bg-black/25')} />)}
          </span>
        )}
      </div>
      <Link to={`/shop/${product.slug}`} className="mt-2 block min-h-[3.25rem]">
        <p className="text-[13px] font-semibold uppercase leading-tight tracking-wide [overflow-wrap:anywhere]">{product.name}</p>
        {lines[0] && <p className="mt-0.5 text-[11px] leading-4 text-ink-400">{lines[0]}</p>}
        <p className="mt-0.5 text-sm font-semibold">{money(product.price)}</p>
      </Link>
      <button
        type="button"
        onClick={() => onAdd(product)}
        disabled={closed}
        className="mt-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-black text-xs font-bold uppercase tracking-[.15em] transition active:scale-[.97] active:bg-black active:text-white disabled:border-ink-700 disabled:text-ink-400"
      >
        {closed ? 'Sold out' : <><Plus size={14} /> Add</>}
      </button>
    </article>
  )
}
