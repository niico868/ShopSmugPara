import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clock, Landmark, Minus, Plus, RefreshCw, Ruler, Truck } from 'lucide-react'
import { getProduct, listProducts } from '../lib/api'
import type { Product as P, ProductVariant } from '../lib/types'
import { Button, Empty, PageLoader, Swatch } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { colorName, READY_TIME } from '../lib/constants'
import { useSettings } from '../lib/settings'
import { nudge } from '../lib/feedback'
import { gaItem, track } from '../lib/analytics'
import { cx, money, uid } from '../lib/format'
import { useCart } from '../store/cart'
import { huntSpot } from '../lib/contraband'
import { sfx } from '../lib/feedback'
import { Tick } from '../components/Feedback'
import { SaleCountdown, useSaleLeft } from '../components/SaleTimer'
import { ProductImg } from '../components/ProductImg'
import { CautionTape, isArchivedDrop } from '../components/CautionTape'
import { applyPageMeta } from '../lib/usePageMeta'
import { usePhone } from '../lib/usePhone'
import { PhoneGrid } from '../components/phone/PhoneGrid'
import { ProductPhoneGallery } from '../components/phone/ProductPhoneGallery'
import { CHARACTER_CATEGORY } from '../lib/character'
import { cardLines } from '../lib/cardLines'
import { WHATSAPP } from '../lib/brand'

/**
 * Size charts per fit, chest width and length in inches with the tee laid flat (audit ticket 16). Each product shows
 * only the sizes it sells; a size with no numbers yet gets a "message us" line instead of a guess.
 */
type Fit = 'regular' | 'oversized' | 'cropped' | 'superCropped'
// Regular: the Shaka Wear chart the design studio already uses. Oversized: Shaka Wear's 7.5 oz Garment Dye Drop
// Shoulder (SHGDD) chart, shakawear.com/pages/size-chart-garment-dye-drop-shoulder.
// Cropped (Sovereignty): owner's XL is 24 wide by 22 long (29 Dec 2026); the other sizes step 2 in of chest and 1 in of
// length per size from it. Super cropped (Sovereignty Female): the same chart cropped 4 in shorter, per the owner.
const step = (xl: [number, number], sizes: string[], lengthCut = 0) => {
  const order = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']
  return Object.fromEntries(sizes.map((sz) => {
    const d = order.indexOf(sz) - order.indexOf('XL')
    return [sz, [String(xl[0] + 2 * d), String(xl[1] + d - lengthCut)]]
  })) as Record<string, [string, string]>
}
const CROP_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']
const GUIDES: Record<Fit, Record<string, [string, string]>> = {
  regular: { S: ['18', '28'], M: ['20', '29'], L: ['22', '30'], XL: ['24', '31'], '2XL': ['26', '32'], '3XL': ['28', '33'] },
  oversized: { XS: ['20 3/4', '25 3/4'], S: ['22 3/4', '26 3/4'], M: ['24 3/4', '27 1/4'], L: ['26 1/2', '29 1/4'], XL: ['28', '31 1/4'], '2XL': ['30', '31 1/4'] },
  cropped: step([24, 22], CROP_SIZES),
  superCropped: step([24, 22], CROP_SIZES, 4),
}
const FIT_NAME: Record<Fit, string> = { regular: 'Regular fit', oversized: 'Oversized fit', cropped: 'Oversized cropped fit', superCropped: 'Super cropped fit' }
const fitOf = (p: P): Fit => {
  const about = (p.description ?? '').toLowerCase()
  if (p.slug === 'sovereignty-fm' || /(super|extra)[ -]cropped/.test(about)) return 'superCropped'
  const line = cardLines(p)[0]?.toLowerCase() ?? ''
  if (line.includes('crop') || about.includes('cropped')) return 'cropped'
  return line.includes('oversized') && !line.includes('regular or') ? 'oversized' : 'regular'
}

/** Shrinks the title with its column so the longest word (e.g. SOVEREIGNTY) fits on one line. The poster font runs about 0.9em per letter. */

export default function Product() {
  const { slug = '' } = useParams()
  const nav = useNavigate()
  const add = useCart((s) => s.add)
  const [p, setP] = useState<P | null | undefined>()
  const [more, setMore] = useState<P[]>([])
  const [color, setColor] = useState('')
  const [variant, setVariant] = useState<ProductVariant | null>(null)
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [guide, setGuide] = useState(false)
  const [shot, setShot] = useState(0)
  const [added, setAdded] = useState(false)
  const [needSize, setNeedSize] = useState(false)
  const { settings } = useSettings()
  // Phones get the simpler, photo-first layout (owner, 28 Dec 2026); tablets and computers are unchanged.
  const phone = usePhone()
  // The in-page Add to bag button; while it is off screen on a phone, a slim bar at the bottom carries it.
  const buyRef = useRef<HTMLDivElement>(null)
  const sizesRef = useRef<HTMLDivElement>(null)
  const [buyVisible, setBuyVisible] = useState(true)
  useEffect(() => {
    const el = buyRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setBuyVisible(e.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  })
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 1800); return () => clearTimeout(t) }, [added])

  useEffect(() => {
    setP(undefined)
    setShot(0)
    getProduct(slug).then((x) => {
      // Character Tees need photos and consent, so they are only sold on /character.
      if (x?.category === CHARACTER_CATEGORY) { nav('/character', { replace: true }); return }
      setP(x)
      if (x) {
        setColor(x.colors[0]); setVariant(x.variants?.[0] ?? null)
        // No size is picked for the buyer: exchanges are limited, so they choose it themselves (audit ticket 5).
        setSize(x.sizes.length === 1 ? x.sizes[0] : ''); setNeedSize(false)
        // Same wording the Worker writes for a first visit, so the tab title is right after moving here from another page.
        const blurb = (x.description || '').replace(/\s+/g, ' ').trim()
        track('view_item', { currency: 'TTD', value: x.price, items: [gaItem({ id: x.slug, name: x.name, price: x.price, category: x.category })] })
        applyPageMeta({ title: `${x.name} | Smug Para heavyweight tee`, description: `${blurb ? `${blurb} ` : ''}TTD ${x.price.toFixed(2)}. Heavyweight streetwear from Trinidad and Tobago.` }, `/shop/${x.slug}`)
      }
    }).catch(() => setP(null))
    listProducts().then((all) => setMore(all.filter((x) => x.slug !== slug && x.category !== CHARACTER_CATEGORY).slice(0, 4))).catch(() => {})
  }, [slug])

  const left = useSaleLeft(p?.sale_ends_at)
  const closed = left === 0

  if (p === undefined) return <PageLoader />
  if (p === null) return <div className="mx-auto max-w-xl px-4 py-20"><Empty title="Design not found"><Link to="/shop" className="text-acid">Back to the shop</Link></Empty></div>

  const variants = p.variants ?? []
  const photos = (variant ? variant.images : [p.image_url, ...(p.images ?? [])]).filter(Boolean)
  const styles = [...new Set(variants.map((v) => v.style))]
  const looks = variant ? variants.filter((v) => v.style === variant.style) : []
  const pick = (v: ProductVariant | undefined) => { if (!v || v === variant) return; sfx('select'); setVariant(v); setShot(0) }
  const pickStyle = (style: string) => pick(variants.find((v) => v.style === style && v.color === variant?.color) ?? variants.find((v) => v.style === style))

  const addToBag = () => {
    if (closed) return
    if (!size) {
      setNeedSize(true)
      sizesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      nudge(sizesRef.current, false)
      return
    }
    const look = variant ? `${variant.style} · ${variant.color}` : color
    add({ id: uid(), kind: 'catalog', product_id: p.id, name: p.name, color: look, size, qty, unit_price: p.price, image_url: variant?.images[0] ?? p.image_url })
    track('add_to_cart', { currency: 'TTD', value: p.price * qty, items: [gaItem({ id: p.slug, name: p.name, price: p.price, qty, variant: `${look} · ${size}`, category: p.category })] })
    // The bag opens by itself, so no toast on top of it (audit ticket 6).
    sfx('success')
    setAdded(true)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 md:py-10">
      <button onClick={() => nav(-1)} className="-mt-3 mb-1 inline-flex items-center gap-2 py-3 text-sm md:mb-3 text-ink-400 hover:text-black"><ArrowLeft size={16} /> Back</button>
      <div className="grid gap-6 md:grid-cols-2 md:gap-10 [&>*]:min-w-0">
        {phone ? <ProductPhoneGallery photos={photos} name={p.name} archived={isArchivedDrop(p)} /> : (
        <div>
          <div {...huntSpot('product-photo')} className="relative aspect-square border border-ink-800 bg-white">
            <ProductImg src={photos[shot]} alt={p.name} sizes="(min-width: 768px) 50vw, 100vw" className="block h-full w-full animate-rise object-contain p-4" key={photos[shot]} />
            {isArchivedDrop(p) && <CautionTape />}
          </div>
          {photos.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {photos.map((src, i) => (
                <button key={src + i} onClick={() => setShot(i)} className={cx('h-20 w-20 border bg-white p-1 transition active:scale-95', i === shot ? 'border-black' : 'border-transparent hover:border-ink-600')} aria-label={`Photo ${i + 1}`}>
                  <ProductImg src={src} alt={`${p.name}, photo ${i + 1}`} sizes="80px" loading="lazy" className="block h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>
        )}
        <div className="[container-type:inline-size]">
          <p className="text-sm font-semibold uppercase tracking-widest text-acid">{p.category}</p>
          {/* The name in the clean sans, so it fits on two lines on a phone; Akira stays for one heading a page (audit ticket 21). */}
          <h1 {...huntSpot('product-name')} className="mt-2 break-words text-[28px] font-bold leading-[1.1] tracking-tight md:text-4xl">{p.name}</h1>
          <p className="mt-3 text-2xl font-semibold">{money(p.price)}</p>

          {p.sale_ends_at && <SaleCountdown endsAt={p.sale_ends_at} className="mt-6" />}

          {variant && styles.length > 1 && <div className="mt-8">
            <p className="mb-3 text-sm font-semibold">Style: <span className="text-ink-400">{variant.style}</span></p>
            <div className="flex flex-wrap gap-2">
              {styles.map((st) => (
                <button key={st} onClick={() => pickStyle(st)} aria-pressed={st === variant.style} className={cx('h-11 rounded-xl border px-4 text-sm font-semibold transition active:scale-95', st === variant.style ? 'border-black bg-black text-white' : 'border-ink-700 hover:border-ink-400')}>{st}</button>
              ))}
            </div>
          </div>}
          {variant && <div className="mt-8">
            <p className="mb-3 text-sm font-semibold">Colour: <span className="text-ink-400">{variant.color}</span></p>
            <div className="flex flex-wrap gap-3">
              {looks.map((v) => (
                <button key={v.id} type="button" title={v.color} aria-label={v.color} aria-pressed={v.id === variant.id} onClick={() => pick(v)}
                  className={cx('grid h-10 w-10 place-items-center rounded-full border-2 transition duration-200 active:scale-90', v.id === variant.id ? 'scale-110 border-acid ring-4 ring-acid/20' : 'border-ink-700 hover:scale-105 hover:border-ink-400')}
                  style={{ background: v.swatch }}>
                  <span className="h-4 w-4 rounded-full" style={{ background: v.print }} />
                </button>
              ))}
            </div>
          </div>}

          {!variant && p.colors.length > 1 && <div className="mt-8">
            <p className="mb-3 text-sm font-semibold">Colour: <span className="text-ink-400">{colorName(color)}</span></p>
            <div className="flex flex-wrap gap-3">{p.colors.map((c) => <Swatch key={c} hex={c} title={colorName(c)} active={c === color} onClick={() => setColor(c)} />)}</div>
          </div>}
          {!variant && p.colors.length === 1 && <p className="mt-6 text-sm font-semibold">Colour: <span className="text-ink-400">{colorName(color)}</span></p>}

          <div className="mt-8" ref={sizesRef}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Size{size ? <span className="font-normal text-ink-400">: {size}</span> : ''}</p>
              <button {...huntSpot('product-size-guide')} onClick={() => setGuide(!guide)} className="-my-3.5 inline-flex items-center gap-1 py-3.5 text-xs text-ink-400 hover:text-black"><Ruler size={14} /> Size guide</button>
            </div>
            <div className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-4">
              {p.sizes.map((s) => (
                <button key={s} onClick={() => { if (s !== size) sfx('select'); setSize(s); setNeedSize(false) }} aria-pressed={s === size} className={cx('h-11 min-w-12 rounded-xl border px-3 text-sm font-semibold transition active:scale-95 max-md:h-12', s === size ? 'border-black bg-black text-white' : 'border-ink-700 hover:border-ink-400')}>{s}</button>
              ))}
            </div>
            {needSize && <p role="alert" className="mt-2 text-sm font-semibold text-acid">Pick your size first. The size guide shows each size’s measurements.</p>}
            {guide && (() => {
              const chart = GUIDES[fitOf(p)]
              const known = p.sizes.filter((sz) => chart[sz])
              const missing = p.sizes.filter((sz) => !chart[sz])
              return <>
                {known.length > 0 && (
                  <table className="mt-4 w-full overflow-hidden rounded-xl text-sm">
                    <caption className="pb-2 text-left text-xs text-ink-400">{FIT_NAME[fitOf(p)]}, in inches, measured with the tee laid flat</caption>
                    <thead className="bg-ink-800 text-left text-ink-400"><tr><th className="p-2">Size</th><th className="p-2">Chest width</th><th className="p-2">Length</th></tr></thead>
                    <tbody>{known.map((sz) => <tr key={sz} className="border-t border-ink-800"><td className="p-2">{sz}</td><td className="p-2">{chart[sz][0]}</td><td className="p-2">{chart[sz][1]}</td></tr>)}</tbody>
                  </table>
                )}
                {missing.length > 0 && (
                  <p className="mt-4 rounded-xl bg-ink-800 p-3 text-sm text-ink-200">{known.length ? `Measurements for ${missing.join(', ')} are on their way.` : `${FIT_NAME[fitOf(p)]} measurements are on their way.`} Tell us your usual size on <a href={WHATSAPP} target="_blank" rel="noreferrer" className="underline">WhatsApp</a> and we&rsquo;ll match it before you order.</p>
                )}
              </>
            })()}
          </div>

          <div ref={buyRef} className="mt-8 flex gap-3">
            <div className="flex items-center rounded-full border border-ink-700">
              <button className="rounded-full p-3 transition active:scale-90 disabled:opacity-30" disabled={qty <= 1} onClick={() => { sfx('tap'); setQty(Math.max(1, qty - 1)) }} aria-label="Decrease"><Minus size={16} /></button>
              <Tick value={qty} className="w-8 text-center font-semibold" />
              <button className="rounded-full p-3 transition active:scale-90" onClick={() => { sfx('tap'); setQty(qty + 1) }} aria-label="Increase"><Plus size={16} /></button>
            </div>
            <Button size="lg" className={cx('min-w-0 flex-1 !px-4 text-center leading-tight', added && '!bg-acid')} onClick={addToBag} disabled={closed}>
              {closed ? 'Sale ended' : added ? <><Check size={18} className="animate-pop-check" /> Added to bag</> : <>Add to bag · <Tick value={p.price * qty}>{money(p.price * qty)}</Tick></>}
            </Button>
          </div>

          {/* What a buyer needs to know before paying, next to the button (audit ticket 14). */}
          <ul className="mt-6 space-y-2 text-sm text-ink-400">
            <li className="flex items-start gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-ink-400" /> Printed to order, {READY_TIME}.</li>
            <li className="flex items-start gap-2"><Truck size={16} className="mt-0.5 shrink-0 text-ink-400" /> Delivery {money(settings.shipping_fee)}{settings.free_shipping_over > 0 ? `, free over ${money(settings.free_shipping_over)}` : ''}, or collect free in Trincity.</li>
            <li className="flex items-start gap-2"><Landmark size={16} className="mt-0.5 shrink-0 text-ink-400" /> Pay by bank transfer: a 50% deposit or the full amount.</li>
            <li className="flex items-start gap-2"><RefreshCw size={16} className="mt-0.5 shrink-0 text-ink-400" /> <span>Wrong size? Tell us within 48 hours for another size or store credit. <Link to="/returns" className="underline hover:text-black">Return policy</Link></span></li>
          </ul>

          {p.description && (
            <div className="mt-8 border-t border-ink-800 pt-6">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest">About this design</h2>
              <p className="whitespace-pre-line text-ink-200">{p.description}</p>
            </div>
          )}
        </div>
      </div>
      {/* Phones: the buy button stays in reach while the photos, sizes and story scroll (audit ticket 4). */}
      {/* Portalled to <body>: the page sits inside an animated wrapper, which would pin a fixed bar to it instead of the screen. */}
      {!closed && !buyVisible && createPortal(
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
          <Button size="lg" className={cx('w-full !px-4', added && '!bg-acid')} onClick={addToBag}>
            {added ? <><Check size={18} /> Added to bag</> : size ? <>Add to bag · {money(p.price * qty)}</> : <>Choose your size · {money(p.price)}</>}
          </Button>
        </div>, document.body,
      )}
      {more.length > 0 && (
        <section className="mt-14 md:mt-20">
          <h2 className="mb-4 font-poster text-3xl md:mb-6 md:text-4xl">You might also like</h2>
          {/* Phones: the same cards as the phone shop, each with its own Add button. */}
          {phone ? <PhoneGrid products={more} /> : <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">{more.map((x) => <ProductCard key={x.id} product={x} />)}</div>}
        </section>
      )}
    </div>
  )
}
