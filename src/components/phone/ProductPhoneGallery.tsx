import { useEffect, useRef, useState } from 'react'
import { cx } from '../../lib/format'
import { huntSpot } from '../../lib/contraband'
import { fitStyle, usePhotoFit } from '../../lib/photoFit'
import { useOnWhite } from '../../lib/onWhite'
import { CautionTape } from '../CautionTape'

/** One photo in the strip: on white, zoomed so the garment fills the square (same as the phone cards). */
function Shot({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  const shown = useOnWhite(src)
  const fit = usePhotoFit(shown)
  return (
    <div className="relative aspect-square w-full shrink-0 snap-center snap-always overflow-hidden bg-white">
      {shown && <img src={shown} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} style={fitStyle(fit)} className="absolute inset-0 h-full w-full object-contain" />}
    </div>
  )
}

/**
 * The product page photos on a phone (owner, 28 Dec 2026, after BAAD Clothing): one big photo edge to edge,
 * swipe for the next (design photo first, the worn photo after), with small dots underneath instead of a
 * thumbnail row. Picking another style or colour swaps the photos and goes back to the first one.
 */
export function ProductPhoneGallery({ photos: list, name, archived }: { photos: string[]; name: string; archived?: boolean }) {
  // A product with no photo yet still gets its white square, so the page doesn't jump.
  const photos = list.length ? list : ['']
  const strip = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const many = photos.length > 1

  // New photos (another style or colour): back to the first one.
  const set = photos.join('|')
  useEffect(() => {
    setAt(0)
    strip.current?.scrollTo({ left: 0 })
  }, [set])

  const onScroll = () => {
    const el = strip.current
    if (el) setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
  }
  const go = (i: number) => {
    const el = strip.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }

  return (
    <div className="-mx-4">
      <div {...huntSpot('product-photo')} className="relative border-y border-ink-800 bg-white">
        <div ref={strip} onScroll={many ? onScroll : undefined} role="group" aria-label={`${name} photos`} className={cx('flex', many && 'no-scrollbar snap-x snap-mandatory overflow-x-auto overscroll-x-contain')}>
          {photos.map((src, i) => <Shot key={src + i} src={src} alt={i === 0 ? name : `${name}, photo ${i + 1}`} eager={i === 0} />)}
        </div>
        {archived && <CautionTape />}
      </div>
      {many && (
        <div className="mt-3 flex justify-center gap-1">
          {photos.map((_, i) => (
            // A bigger tap area than the dot itself, so it is easy to hit with a thumb.
            <button key={i} type="button" onClick={() => go(i)} aria-label={`Photo ${i + 1}`} aria-current={i === at} className="-my-2 px-1 py-2">
              <span className={cx('block h-1.5 rounded-full transition-all duration-300', i === at ? 'w-5 bg-black' : 'w-1.5 bg-black/25')} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
