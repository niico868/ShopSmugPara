import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Brush, Instagram } from 'lucide-react'
import { listProducts } from '../lib/api'
import { CHARACTER_CATEGORY } from '../lib/character'
import type { Product } from '../lib/types'
import { cx, money } from '../lib/format'
import { READY_TIME } from '../lib/constants'
import { useSettings } from '../lib/settings'
import { huntSpot } from '../lib/contraband'
import { useReveal } from '../lib/reveal'
import { sfx } from '../lib/feedback'
import { COMMUNITY, CORE_MESSAGE, INSTAGRAM, TIKTOK, brandMark } from '../lib/brand'
import { TikTokIcon } from '../components/icons'
import { saleEnded } from '../components/SaleTimer'
import { PhoneGrid } from '../components/phone/PhoneGrid'
import HeroBanner from '../components/HeroBanner'
import { CODES, CommunityInvite, STEPS } from './Home'

/** A section that fades up gently as it scrolls in: the lighter phone version of the computer site's motion. */
function Rise({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  const ref = useReveal<HTMLDivElement>()
  return <section id={id} ref={ref} className={cx('reveal', className)}>{children}</section>
}

/**
 * The phone home page (owner, 28 Dec 2026, after BAAD Clothing): it opens straight on the products, two a row,
 * each with its own Add button. The brand story, design studio and community follow in a lighter form, without
 * the computer site's moving pattern, glow or scanner.
 */
export default function PhoneHome() {
  const { settings } = useSettings()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [cat, setCat] = useState('All')
  useEffect(() => { listProducts().then((all) => setProducts(all.filter((p) => p.category !== CHARACTER_CATEGORY))).catch(() => setProducts([])) }, [])
  const list = products ?? []
  const cats = useMemo(() => ['All', ...new Set(list.map((p) => p.category))], [list])
  const shown = cat === 'All' ? list : list.filter((p) => p.category === cat)
  const fromPrice = list.filter((p) => !saleEnded(p)).reduce((m, p) => Math.min(m, p.price), Infinity)
  const community = settings.community_url || COMMUNITY
  // "Our story" in the phone menu links here as /#story; go there once the grid above it has its height.
  const { hash } = useLocation()
  useEffect(() => {
    if (hash !== '#story' || !products) return
    const t = setTimeout(() => document.getElementById('story')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [hash, products])

  return (
    <>
      <HeroBanner />
      <section className="px-4 pt-5">
        <div className="flex items-end justify-between gap-3">
          <h1 {...huntSpot('home-arrivals')} className="font-poster text-3xl uppercase leading-none">The shop</h1>
          <Link to="/shop" className="-my-3 py-3 text-[11px] font-semibold uppercase tracking-[.2em] text-ink-400">Search</Link>
        </div>
        {/* The offer in one line, so a first-time visitor knows what is sold and how buying works (audit ticket 13). */}
        <p className="mt-2 text-[13px] leading-snug text-ink-400">
          Heavyweight tees printed to order in Trinidad and Tobago{Number.isFinite(fromPrice) ? `, from ${money(fromPrice)}` : ''}. Delivery {money(settings.shipping_fee)}, pay by bank transfer.
        </p>
        {cats.length > 2 && (
          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
            {cats.map((c) => (
              <button key={c} onClick={() => { if (c !== cat) sfx('select'); setCat(c) }} aria-pressed={c === cat}
                className={cx('h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-semibold uppercase tracking-wider transition active:scale-95', c === cat ? 'bg-black text-white' : 'bg-ink-800 text-ink-200')}>{c}</button>
            ))}
          </div>
        )}
        <div {...huntSpot('home-drop')} className="mt-5">
          {!products ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-square animate-pulse bg-ink-900" />)}
            </div>
          ) : shown.length ? <PhoneGrid products={shown} /> : <p className="py-10 text-center text-sm text-ink-400">New pieces are on the way.</p>}
        </div>
      </section>

      {/* The story, kept short for phones. */}
      <Rise id="story" className="mt-16 scroll-mt-20 bg-black px-5 py-12 text-center text-white">
        <p className="text-[11px] font-semibold uppercase tracking-[.3em] text-acid">Brand codes</p>
        <h2 {...huntSpot('home-headline')} className="mx-auto mt-3 w-max max-w-full font-pirate text-4xl leading-[.95]">Faith Rewards<br /><span className="text-acid">The Brave</span></h2>
        <p className="mx-auto mt-4 max-w-xs font-pirate text-2xl leading-tight text-white/90">{CORE_MESSAGE}</p>
        <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 text-left">
          {CODES.map((c, i) => (
            <div key={c.t} className="w-[78%] shrink-0 snap-center border border-white/15 p-5">
              <p {...huntSpot(`home-code-${i + 1}`)} className="w-max font-pirate text-4xl">{c.t}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-white/65">{c.d}</p>
            </div>
          ))}
        </div>
      </Rise>

      <Rise className="px-5 pt-14 text-center">
        <span aria-hidden className="mx-auto block h-14 w-14" style={brandMark('/brand/sp-monogram.svg', '#F34949')} />
        <h2 {...huntSpot('home-who')} className="mx-auto mt-4 w-max font-pirate text-4xl">Who We Are</h2>
        <p className="mt-4 text-sm leading-relaxed text-ink-400">
          Smuggler&rsquo;s Paradise began on the beaches of Trinidad and Tobago, in the places the system forgot, where we moved in the gaps and carved our own road.
        </p>
        <p {...huntSpot('home-way-of-life')} className="mt-4 font-pirate text-2xl">That&rsquo;s not a brand story. That&rsquo;s a way of life.</p>
        <div className="mt-6 flex justify-center gap-3">
          <a href={INSTAGRAM} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 border border-black px-5 text-xs font-semibold uppercase tracking-[.2em]"><Instagram size={16} /> Instagram</a>
          <a href={TIKTOK} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 border border-black px-5 text-xs font-semibold uppercase tracking-[.2em]"><TikTokIcon size={16} /> TikTok</a>
        </div>
      </Rise>

      <Rise className="px-4 pt-14">
        <div className="grid gap-3">
          <Link {...huntSpot('home-studio')} to="/design" className="block bg-ink-900 p-6 active:scale-[.99]">
            <p className="text-[11px] font-semibold uppercase tracking-[.3em] text-acid">Customs</p>
            <p className="mt-2 font-poster text-2xl uppercase leading-none">Got an idea? Bring it to life.</p>
            <p className="mt-2 text-sm text-ink-400">Upload your art or add text on a regular or oversized tee, and see it live.</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold"><Brush size={16} /> Design your own <ArrowRight size={14} /></span>
          </Link>
          <Link to="/character" className="block bg-black p-6 text-white active:scale-[.99]">
            <p className="text-[11px] font-semibold uppercase tracking-[.3em] text-acid-light">SPxGTA</p>
            <p className="mt-2 font-poster text-2xl uppercase leading-none">Put yourself in the world</p>
            <p className="mt-2 text-sm text-white/60">Send a selfie and we draw you as a Smug City character, printed on a heavyweight tee.</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">See Character Tees <ArrowRight size={14} /></span>
          </Link>
        </div>
      </Rise>

      <Rise className="px-4 pt-12">
        <p className="text-[11px] font-semibold uppercase tracking-[.3em] text-ink-400">How it works</p>
        <ol className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5">
          {STEPS.map((s, i) => (
            <li key={s.t} {...(i === 2 ? huntSpot('home-step-3') : {})} className="border-t border-black pt-3">
              <p className="font-poster text-xs text-acid">0{i + 1}</p>
              <p className="mt-1 text-sm font-semibold uppercase tracking-wide">{s.t}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-400">{s.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-ink-400">Every piece is printed for you, {READY_TIME}.</p>
      </Rise>

      <CommunityInvite href={community} />
    </>
  )
}
