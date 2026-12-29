import { Link } from 'react-router-dom'
import { READY_TIME } from '../lib/constants'
import { money } from '../lib/format'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, Brush, Instagram } from 'lucide-react'
import { listProducts } from '../lib/api'
import { CHARACTER_CATEGORY } from '../lib/character'
import type { Product } from '../lib/types'
import { ProductCard } from '../components/ProductCard'
import { byColour } from '../lib/teeColour'
import { TeeMockup } from '../components/TeeMockup'
import { Button } from '../components/ui'
import { useSettings } from '../lib/settings'
import { COMMUNITY, COMMUNITY_NAME, CORE_MESSAGE, INSTAGRAM, TIKTOK, brandMark } from '../lib/brand'
import { TikTokIcon, WhatsAppIcon } from '../components/icons'
import { huntSpot } from '../lib/contraband'
import { XrayScan, scanFrames } from '../components/XrayScan'
import { saleEnded, useSaleLeft, shortLeft } from '../components/SaleTimer'
import { dropPhase } from '../lib/dropSchedule'
import { ProductImg } from '../components/ProductImg'
import HeroBanner from '../components/HeroBanner'
import { GlowField } from '../components/GlowField'
import { usePhone } from '../lib/usePhone'
import PhoneHome from './PhoneHome'

export const STEPS: { t: string; d: ReactNode }[] = [
  { t: 'Pick a tee', d: 'Shop a drop, or choose a regular or oversized blank.' },
  { t: 'Make it yours', d: 'Add text and artwork, front and back.' },
  { t: 'We redesign and print', d: <>Your design is <em>elevated</em>, printed and {READY_TIME}.</> },
  { t: 'Track it live', d: 'Follow each step with your order code.' },
]

export const CODES = [
  { t: 'Sovereignty', d: 'No handouts. No masters. No outside control.\nWe answer to who we rely on.' },
  { t: 'Risk', d: 'No Risk No Reward.\nRisk is the tax on freedom. We pay it willingly. Every time.' },
  { t: 'Purpose', d: 'Every move answers to something.\nOurs isn\u2019t random.' },
]

const FOLLOW = 'inline-flex items-center gap-2 border border-black px-6 py-3 text-xs font-semibold uppercase tracking-[.2em] transition hover:bg-black hover:text-white'

/** Phones get the simpler, product-first home (owner, 28 Dec 2026); tablets and computers keep the full one. */
export default function Home() {
  return usePhone() ? <PhoneHome /> : <DesktopHome />
}

function DesktopHome() {
  const { settings } = useSettings()
  const [products, setProducts] = useState<Product[]>([])
  useEffect(() => { listProducts().then((all) => setProducts(all.filter((p) => p.category !== CHARACTER_CATEGORY))).catch(() => {}) }, [])
  const featured = products.filter((p) => p.featured)
  const shown = (featured.length ? featured : products).slice(0, 8)
  // The hero copy switches on its own with TT time; re-check every minute.
  const [dock, setDock] = useState(() => dropPhase())
  useEffect(() => {
    const t = setInterval(() => setDock(dropPhase()), 60_000)
    return () => clearInterval(t)
  }, [])
  const community = settings.community_url || COMMUNITY
  const fromPrice = products.filter((p) => !saleEnded(p)).reduce((m, p) => Math.min(m, p.price), Infinity)

  // This week's cargo: the limited drop still on sale.
  const cargo = products.find((p) => p.sale_ends_at && !saleEnded(p))
  // While the cargo is on the dock it leads the hero. Mon/Tue (or once it closes) another available piece takes its place.
  const lead = (dock.phase === 'live' && cargo) || shown.find((p) => !saleEnded(p)) || products.find((p) => !saleEnded(p))
  // A live limited drop with several looks (the 11/11 drop) takes over the hero with the X-ray scanner.
  const drop = products.find((p) => (p.variants?.length ?? 0) > 1 && p.sale_ends_at && !saleEnded(p))
  const frames = useMemo(() => (drop?.variants ? scanFrames(drop.variants) : []), [drop])
  const dropLeft = useSaleLeft(drop?.sale_ends_at)

  return (
    <>
      {/* Owner's banner from Admin > Website Control (only when switched on). */}
      <HeroBanner />
      {/* White-led hero (audit ticket 22): the monogram pattern and red silk stay, drawn faintly on white; black is kept
          for the brand codes band below. */}
      <section className="hero--light relative overflow-hidden bg-white text-black">
        {/* The Smugglers Paradise monogram pattern, drifting slowly behind the hero (index.css .hero-pattern). */}
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><span className="hero-pattern" /></span>
        {/* The red moving silk, seen only through the pattern's icons (owner, 20 Dec 2026): the canvas is masked by
            the same tile, drifting in step with the pattern underneath. */}
        <span aria-hidden className="hero-pattern-glow pointer-events-none absolute inset-0"><GlowField mode="silk" /></span>
        {/* Soft white wash on the copy side so the headline always reads cleanly over the pattern. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_70%_at_25%_50%,rgba(255,255,255,.85),transparent_75%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div className="animate-rise">
            {/* Owner, 10 Dec 2026: keep the hero clean, just the tagline and two smaller buttons. */}
            <h1 {...huntSpot('home-headline')} className="font-pirate text-[13vw] leading-[.95] sm:text-7xl lg:text-8xl">
              Faith Rewards<br /><span className="text-acid">The Brave</span>
            </h1>
            {/* The offer in one line, so a first-time visitor knows what is sold and how buying works (audit ticket 13). */}
            <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-200 sm:text-base">
              Heavyweight tees printed to order in Trinidad and Tobago{Number.isFinite(fromPrice) ? `, from ${money(fromPrice)}` : ''}. Delivery {money(settings.shipping_fee)}, pay by bank transfer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop"><Button className="!bg-black !text-white hover:!bg-acid">Shop <ArrowRight size={16} /></Button></Link>
              <Link to="/design"><Button variant="outline" className="!border-black !text-black hover:!bg-black hover:!text-white"><Brush size={16} /> Design your own</Button></Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            {drop && frames.length > 1 ? (
              <Link {...huntSpot('home-drop')} to={`/shop/${drop.slug}`} className="group block border border-black/10 bg-white p-2 text-black transition hover:-translate-y-1 sm:p-3">
                <XrayScan frames={frames} />
                <span className="mt-2 flex items-baseline justify-between gap-3 border-t border-black px-1 pt-3 sm:mt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[.15em] text-acid sm:tracking-[.25em]">
                    Limited drop{dropLeft ? ` · ${shortLeft(dropLeft)} left` : ''}
                  </span>
                  <span className="shrink-0 whitespace-nowrap font-pirate text-2xl">{drop.name}</span>
                </span>
              </Link>
            ) : lead ? (
              <Link {...huntSpot('home-drop')} to={`/shop/${lead.slug}`} className="hero-glass group block p-2 text-black sm:p-3">
                {/* Multiplied onto the glass, so the photo's white backdrop takes the panel's soft grey. */}
                <ProductImg src={lead.image_url} alt={lead.name} className="block aspect-square w-full scale-[1.04] object-contain mix-blend-multiply" />
                <span className="mt-2 flex items-baseline justify-between gap-3 border-t border-black/60 px-1 pt-3 sm:mt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[.25em] text-acid">{dock.phase === 'closed' ? 'On the shelf' : 'New drop'}</span>
                  <span className="font-pirate text-2xl">{lead.name}</span>
                </span>
              </Link>
            ) : (
              <span role="img" aria-label={settings.store_name} className="block aspect-[1/.62] w-full" style={brandMark('/brand/emblem.svg', '#ffffff')} />
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="mb-8 flex items-end justify-between border-b border-black pb-3">
          <h2 {...huntSpot('home-arrivals')} className="font-poster text-2xl uppercase tracking-wide sm:text-4xl">New arrivals</h2>
          <Link to="/shop" className="-my-3.5 shrink-0 py-3.5 text-xs font-semibold uppercase tracking-[.2em] hover:text-acid">View all</Link>
        </div>
        {shown.length ? (
          // One continuous grid, tees of a colour together and closed drops last (audit ticket 20).
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
            {[...byColour(shown).flatMap((g) => g.items)].sort((a, b) => Number(saleEnded(a)) - Number(saleEnded(b))).map((p, i) => <ProductCard key={p.id} product={p} delay={i} />)}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-ink-400">New pieces are on the way.</p>
        )}
      </section>

      <section className="mt-24 bg-black text-white">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <p className="text-center text-xs font-semibold uppercase tracking-[.3em] text-acid">Brand codes</p>
          <p className="mx-auto mt-4 max-w-3xl text-center font-pirate text-3xl leading-tight sm:text-4xl">{CORE_MESSAGE}</p>
          <div className="mt-12 grid gap-10 text-center md:grid-cols-3">
            {CODES.map((c, i) => (
              <div key={c.t}>
                <p {...huntSpot(`home-code-${i + 1}`)} className="mx-auto w-max font-pirate text-5xl">{c.t}</p>
                <p className="mx-auto mt-3 max-w-xs whitespace-pre-line text-sm text-white/65">{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CommunityInvite href={community} />

      <section className="mx-auto max-w-2xl px-4 pt-20 text-center">
        <span aria-hidden className="mx-auto block h-20 w-20" style={brandMark('/brand/sp-monogram.svg', '#F34949')} />
        <h2 {...huntSpot('home-who')} className="mx-auto mt-6 w-max font-pirate text-4xl">Who We Are</h2>
        <p className="mt-5 text-ink-400">
          Smuggler&rsquo;s Paradise wasn&rsquo;t born as a brand. It began on the beaches of Trinidad and Tobago, in the places the system forgot,
          where we moved in the gaps, built in the margins and carved our own road. It&rsquo;s for those who treat freedom, wealth and risk
          as part of the same language.
        </p>
        <p {...huntSpot('home-way-of-life')} className="mt-5 font-pirate text-3xl">That&rsquo;s not a brand story. That&rsquo;s a way of life.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={INSTAGRAM} target="_blank" rel="noreferrer" className={FOLLOW}>
            <Instagram size={16} /> Instagram
          </a>
          <a href={TIKTOK} target="_blank" rel="noreferrer" className={FOLLOW}>
            <TikTokIcon size={16} /> TikTok
          </a>
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[.2em] text-ink-400">Follow @smugglerparadise</p>
        <a href={community} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-acid underline decoration-2 underline-offset-4 hover:text-acid-dark">
          <WhatsAppIcon size={16} /> Join the {COMMUNITY_NAME} <ArrowRight size={14} />
        </a>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24">
        <div {...huntSpot('home-studio')} className="grid items-center gap-8 overflow-hidden bg-ink-900 md:grid-cols-2">
          <div className="p-8 md:p-14">
            <p className="text-xs font-semibold uppercase tracking-[.3em] text-acid">Design studio</p>
            <h2 className="mt-3 font-poster text-4xl uppercase leading-none">Got an idea?<br />Bring it to life.</h2>
            <p className="mt-4 max-w-md text-ink-400">Pick a regular or oversized Shaka Wear tee in black, white, cream or grey. Upload your artwork, add text, or use the Smug Para pack of official marks and quotes. Preview it live and order in minutes.</p>
            <Link to="/design"><Button size="lg" className="mt-6">Design your own <ArrowRight size={18} /></Button></Link>
          </div>
          <div className="flex justify-center gap-2 px-6 pb-8 md:pb-0">
            <TeeMockup color="#111111" fit="oversized" className="w-1/2 max-w-[260px]" />
            <TeeMockup color="#efe6d2" fit="regular" className="w-1/2 max-w-[260px]" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-20">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.t} {...(i === 2 ? huntSpot('home-step-3') : {})} className="border-t border-black pt-4">
              <p className="font-poster text-sm text-acid">0{i + 1}</p>
              <p className="mt-2 font-semibold uppercase tracking-wide">{s.t}</p>
              <p className="mt-1 text-sm text-ink-400">{s.d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

/**
 * The community invite. Belonging first (the crew), then a reason to join now (first word on each
 * Wednesday cargo), then the cost of saying yes kept tiny (free, one tap, leave anytime).
 */
export function CommunityInvite({ href }: { href: string }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20">
      <div className="relative overflow-hidden bg-black px-6 py-10 text-white sm:px-12 sm:py-14">
        <span aria-hidden className="pointer-events-none absolute -left-24 top-1/2 h-64 w-96 -translate-y-1/2 opacity-[.06]" style={brandMark('/brand/emblem.svg', '#ffffff')} />
        <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.3em] text-acid-light">The inner circle</p>
            <h2 className="mt-3 font-pirate text-4xl leading-none sm:text-5xl">Join Smuggler World</h2>
            <p className="mt-4 max-w-lg text-white/70">
              Be first to know when the next drop lands, get the details before everyone scrolls past them, and link up with the rest of the crew.
            </p>
          </div>
          <div className="md:justify-self-end">
            <a href={href} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center gap-2 bg-[#25D366] px-7 py-4 text-sm font-bold uppercase tracking-[.15em] text-black transition hover:bg-white sm:w-auto">
              <WhatsAppIcon size={20} /> Join the community
            </a>
            <p className="mt-3 text-center text-xs text-white/50 md:text-right">Free. Opens WhatsApp. Leave anytime.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
