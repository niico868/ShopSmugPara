import { Link } from 'react-router-dom'
import type { Product } from '../lib/types'
import { money } from '../lib/format'
import { shortLeft, useSaleLeft } from './SaleTimer'
import { fitStyle, usePhotoFit } from '../lib/photoFit'
import { cardLines } from '../lib/cardLines'
import { useOnWhite } from '../lib/onWhite'
import { CautionTape, isArchivedDrop } from './CautionTape'
import { useReveal } from '../lib/reveal'
import { photoSizes } from './ProductImg'

/** `delay` staggers cards in a grid so they rise in one after another. */
export function ProductCard({ product, delay = 0 }: { product: Product; delay?: number }) {
  // Photos shot on black are shown on white like the rest (lib/onWhite).
  // The shop's own photos use their small WebP copies straight away and skip the repaint (audit ticket 15).
  const fSmall = photoSizes(product.image_url)
  const bSmall = photoSizes(product.images?.[0])
  const fPainted = useOnWhite(fSmall ? null : product.image_url)
  const bPainted = useOnWhite(bSmall ? null : product.images?.[0])
  const front = fSmall?.src ?? fPainted
  const back = bSmall?.src ?? bPainted
  const left = useSaleLeft(product.sale_ends_at)
  const frontFit = usePhotoFit(fSmall?.small ?? front)
  const backFit = usePhotoFit(bSmall?.small ?? back)
  const reveal = useReveal<HTMLDivElement>()
  return (
    <Link to={`/shop/${product.slug}`} className="group block animate-rise transition active:scale-[.98]" style={{ animationDelay: `${Math.min(delay, 8) * 50}ms` }}>
      <div className="relative aspect-square overflow-hidden border border-ink-800 bg-white">
        {/* Photos are zoomed so the shirt fills the card instead of floating in white margin. */}
        {/* The garment fades and glides in through the card's white as it scrolls into view (lib/reveal). */}
        <div ref={reveal} className="reveal absolute inset-0" style={{ transitionDelay: `${(delay % 4) * 70}ms` }}>
        <div className="absolute inset-0 transition duration-500 group-hover:scale-[1.04]">
          {front && <img src={front} srcSet={fSmall?.srcSet} sizes={fSmall ? '(min-width: 1024px) 25vw, 50vw' : undefined} alt={product.name} loading="lazy" decoding="async" style={fitStyle(frontFit)} className="absolute inset-0 h-full w-full object-contain transition-transform duration-300" />}
          {back && (
            <img src={back} srcSet={bSmall?.srcSet} sizes={bSmall ? '(min-width: 1024px) 25vw, 50vw' : undefined} alt={`${product.name}, back`} loading="lazy" decoding="async" style={fitStyle(backFit)} className="absolute inset-0 h-full w-full object-contain opacity-0 transition duration-500 group-hover:opacity-100" />
          )}
        </div>
        </div>
        {isArchivedDrop(product) && <CautionTape />}
        {left !== null && (
          <span className={left === 0 ? 'absolute left-2 top-2 z-20 max-w-[calc(100%-1rem)] bg-ink-800 px-2 py-1 text-[11px] font-bold uppercase leading-tight tracking-wide text-ink-400' : 'absolute left-2 top-2 max-w-[calc(100%-1rem)] bg-black px-2 py-1 text-[11px] font-bold uppercase leading-tight tracking-wide text-white'}>
            {left === 0 ? 'Drop closed' : `Limited · ${shortLeft(left)} left`}
          </span>
        )}
      </div>
      {/* Centred and stacked, so a long name can never collide with the price on a narrow screen. */}
      <div className="mt-3 text-center text-sm">
        <p className="font-semibold uppercase tracking-wide [overflow-wrap:anywhere] group-hover:text-acid">{product.name}</p>
        {cardLines(product).map((l) => <p key={l} className="text-xs leading-5 text-ink-400">{l}</p>)}
        <p className="mt-1 font-semibold">{money(product.price)}</p>
      </div>
    </Link>
  )
}
