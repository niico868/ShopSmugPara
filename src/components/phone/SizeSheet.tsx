import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Ruler, X } from 'lucide-react'
import type { Product, ProductVariant } from '../../lib/types'
import { cx, money } from '../../lib/format'
import { colorName } from '../../lib/constants'
import { sfx } from '../../lib/feedback'
import { addProductToBag } from '../../lib/bagLine'
import { cardPhotos } from '../../lib/modelPhoto'
import { ProductImg } from '../ProductImg'
import { Swatch } from '../ui'

/**
 * The size pop-up for adding straight from the phone grid (owner, 28 Dec 2026). It slides up from the bottom,
 * asks for the look (when a design comes in more than one) and the size, then puts it in the bag. No size is picked
 * for the buyer, the same as the product page (audit ticket 5).
 */
export function SizeSheet({ product, onClose }: { product: Product | null; onClose: () => void }) {
  // Keep the last product while the sheet slides away, so it doesn't empty out mid-animation.
  const [shown, setShown] = useState<Product | null>(product)
  const [open, setOpen] = useState(false)
  const [variant, setVariant] = useState<ProductVariant | null>(null)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [needSize, setNeedSize] = useState(false)

  useEffect(() => {
    if (product) {
      setShown(product)
      setVariant(product.variants?.[0] ?? null)
      setColor(product.colors[0] ?? '')
      setSize(product.sizes.length === 1 ? product.sizes[0] : '')
      setNeedSize(false)
      requestAnimationFrame(() => setOpen(true))
    } else {
      setOpen(false)
    }
  }, [product])

  // No page scrolling behind the sheet, and the Escape key closes it.
  useEffect(() => {
    if (!product) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = overflow; window.removeEventListener('keydown', esc) }
  }, [product, onClose])

  if (!shown) return null
  const p = shown
  const variants = p.variants ?? []
  const styles = [...new Set(variants.map((v) => v.style))]
  const looks = variant ? variants.filter((v) => v.style === variant.style) : []
  const pick = (v?: ProductVariant) => { if (v && v !== variant) { sfx('select'); setVariant(v) } }
  const photo = variant?.images[0] ?? cardPhotos(p)[0]

  const add = () => {
    if (!size) { setNeedSize(true); sfx('error'); return }
    addProductToBag(p, { variant, color, size })
    onClose()
  }

  return createPortal(
    <div className={cx('fixed inset-0 z-50 md:hidden', !product && 'pointer-events-none')} role="dialog" aria-modal="true" aria-label={`Add ${p.name} to your bag`}>
      <div onClick={onClose} className={cx('absolute inset-0 bg-black/55 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} />
      <div
        onTransitionEnd={() => { if (!product) setShown(null) }}
        className={cx('absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-3xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_40px_rgba(0,0,0,.25)] transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)]', open ? 'translate-y-0' : 'translate-y-full')}
      >
        <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink-700" />
        <div className="flex items-start gap-3">
          <ProductImg src={photo} alt="" className="h-20 w-20 shrink-0 border border-ink-800 bg-white object-contain p-1" />
          <div className="min-w-0 flex-1 pt-1">
            <p className="font-semibold uppercase leading-tight tracking-wide [overflow-wrap:anywhere]">{p.name}</p>
            <p className="mt-1 text-lg font-semibold">{money(p.price)}</p>
          </div>
          <button onClick={onClose} className="-mr-2 -mt-1 rounded-full p-2.5 text-ink-400 hover:bg-ink-800 hover:text-black" aria-label="Close"><X size={20} /></button>
        </div>

        {variant && styles.length > 1 && (
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">Style: <span className="font-normal text-ink-400">{variant.style}</span></p>
            <div className="flex flex-wrap gap-2">
              {styles.map((st) => (
                <button key={st} onClick={() => pick(variants.find((v) => v.style === st && v.color === variant.color) ?? variants.find((v) => v.style === st))} aria-pressed={st === variant.style}
                  className={cx('h-11 rounded-xl border px-4 text-sm font-semibold transition active:scale-95', st === variant.style ? 'border-black bg-black text-white' : 'border-ink-700')}>{st}</button>
              ))}
            </div>
          </div>
        )}
        {variant && looks.length > 1 && (
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">Colour: <span className="font-normal text-ink-400">{variant.color}</span></p>
            <div className="flex flex-wrap gap-3">
              {looks.map((v) => (
                <button key={v.id} type="button" aria-label={v.color} aria-pressed={v.id === variant.id} onClick={() => pick(v)}
                  className={cx('grid h-11 w-11 place-items-center rounded-full border-2 transition active:scale-90', v.id === variant.id ? 'border-acid ring-4 ring-acid/20' : 'border-ink-700')} style={{ background: v.swatch }}>
                  <span className="h-4 w-4 rounded-full" style={{ background: v.print }} />
                </button>
              ))}
            </div>
          </div>
        )}
        {!variant && p.colors.length > 1 && (
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">Colour: <span className="font-normal text-ink-400">{colorName(color)}</span></p>
            <div className="flex flex-wrap gap-3">{p.colors.map((c) => <Swatch key={c} hex={c} title={colorName(c)} active={c === color} onClick={() => setColor(c)} />)}</div>
          </div>
        )}

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Size{size ? <span className="font-normal text-ink-400">: {size}</span> : ''}</p>
            <Link to={`/shop/${p.slug}`} onClick={onClose} className="-my-3 inline-flex items-center gap-1 py-3 text-xs text-ink-400 underline-offset-2 hover:underline"><Ruler size={14} /> Size guide and details</Link>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {p.sizes.map((s) => (
              <button key={s} onClick={() => { if (s !== size) sfx('select'); setSize(s); setNeedSize(false) }} aria-pressed={s === size}
                className={cx('h-12 rounded-xl border text-sm font-semibold transition active:scale-95', s === size ? 'border-black bg-black text-white' : 'border-ink-700')}>{s}</button>
            ))}
          </div>
          {needSize && <p role="alert" className="mt-2 text-sm font-semibold text-acid">Pick your size first.</p>}
        </div>

        <button onClick={add} className={cx('mt-6 flex h-14 w-full items-center justify-center rounded-full text-sm font-bold uppercase tracking-[.15em] text-white transition active:scale-[.98]', size ? 'bg-black' : 'bg-black/80')}>
          {size ? `Add to bag · ${money(p.price)}` : 'Choose your size'}
        </button>
        <p className="mt-3 text-center text-xs text-ink-400">Printed to order. Pay by bank transfer at checkout.</p>
      </div>
    </div>,
    document.body,
  )
}
