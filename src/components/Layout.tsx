import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Suspense, useEffect, useState } from 'react'
import { ArrowUp, Download, Instagram, Mail, Menu, Phone, ShoppingBag, X, Sparkles, User } from 'lucide-react'
import { useAccount } from '../lib/auth'
import { useCart, cartCount } from '../store/cart'
import { useSettings } from '../lib/settings'
import { DEMO } from '../lib/supabase'
import { cx } from '../lib/format'
import { CartDrawer } from './CartDrawer'
import { Pirogue } from './Pirogue'
import { PointsBin, PointsFx } from './Points'
import { syncPoints } from '../lib/points'
import { HuntCoin, TreasureMap } from './Contraband'
import { huntSpot } from '../lib/contraband'
import { SoundToggle } from './Intro'
import { TikTokIcon, WhatsAppIcon } from './icons'
import { BRAND_LINE, COMMUNITY, COMMUNITY_NAME, EMAIL, EMAIL_HREF, INSTAGRAM, PHONE, PHONE_HREF, TAGLINE, TIKTOK, WHATSAPP_CHAT } from '../lib/brand'
import { usePageMeta } from '../lib/usePageMeta'
import { RouteProgress, SfxToggle, Tick, TopProgress } from './Feedback'

const HELP_LINKS = [
  { to: '/faq', label: 'FAQ' },
  { to: '/returns', label: 'Return policy' },
  { to: '/terms', label: 'Terms of service' },
  { to: '/privacy', label: 'Privacy policy' },
]

// TEMPORARY (asked 9 Dec 2026): a WeTransfer download link at the bottom of every page.
// It hides itself after TEMP_LINK_UNTIL (24 hours after it was asked for); delete this block in the removal PR.
const TEMP_LINK = 'https://we.tl/t-3VvaJFCDLKmBdOm0'
const TEMP_LINK_UNTIL = Date.parse('2026-12-10T13:32:00Z')

// Footer links are 44px tall on phones (a comfortable tap), and tighten up from tablet size.
const FOOT_LINK = 'block w-max py-3 hover:text-white md:py-1'
const FOOT_CONTACT = 'flex w-max items-center gap-2 py-3 text-white/60 hover:text-white md:py-1.5'

const links = [
  { to: '/shop', label: 'Shop' },
  { to: '/design', label: 'Customs' },
  { to: '/track', label: 'Track' },
  { to: '/faq', label: 'FAQ' },
]

/**
 * The mark and the shop name.
 * - `header`: in the top bar. On phones the name is shortened ("Smug Para") and the logo box takes whatever room the
 *   icons leave; if the name wouldn't fit there it steps aside entirely (a container query in index.css), so it can
 *   never run under the treasure chest or points pill whatever the phone width or points count. On small tablets
 *   (768-879px) it also steps aside so it never runs into the nav links.
 * - `compact`: the admin sidebar, short name in a smaller size.
 */
export function Logo({ className, light, header, compact }: { className?: string; light?: boolean; header?: boolean; compact?: boolean }) {
  const { settings } = useSettings()
  const full = settings.store_name
  const short = full.replace(/\s+app$/i, '')
  return (
    <Link to="/" aria-label="Smugglers Paradise home" className={cx('group flex items-center gap-2.5', header && 'logo-fit max-md:min-w-0 max-md:flex-1', className)}>
      <img src={light ? '/brand/logo-mark-white.svg' : '/brand/logo-mark.svg'} alt="" className={cx('w-auto shrink-0 transition group-hover:-rotate-6', compact ? 'h-8' : 'h-9 sm:h-10')} />
      {compact ? (
        <span className="whitespace-nowrap font-poster text-sm uppercase tracking-wider">{short}</span>
      ) : (
        <span className={cx('logo-name whitespace-nowrap font-poster text-sm uppercase tracking-wider sm:text-lg', !header && 'max-[339px]:hidden', header && 'md:max-[879px]:hidden')}>
          <span className="sm:hidden">{short}</span><span className="max-sm:hidden">{full}</span>
        </span>
      )}
    </Link>
  )
}

/** On a shared design, a callout under the glowing "Design your own" link (or the phone menu button) that invites people to make their own. */
function DesignTip({ onClose, align }: { onClose: () => void; align: 'center' | 'right' }) {
  const centre = align === 'center'
  return (
    <div role="note" className={cx('absolute top-full z-50 mt-8 w-60 animate-pop-in rounded-2xl bg-black p-4 pr-9 text-left text-white shadow-[0_10px_40px_rgba(243,73,73,.45)] ring-2 ring-acid', centre ? 'left-1/2 -ml-[7.5rem]' : '-right-1')}>
      <span aria-hidden className={cx('absolute -top-2 h-4 w-4 rotate-45 bg-black ring-2 ring-acid [clip-path:polygon(0_0,100%_0,0_100%)]', centre ? 'left-1/2 -ml-2' : 'right-4')} />
      <ArrowUp aria-hidden size={18} className={cx('absolute -top-7 animate-bounce text-acid', centre ? 'left-1/2 -ml-[9px]' : 'right-[15px]')} />
      <p className="font-poster text-sm uppercase tracking-wider">Like this tee?</p>
      <p className="mt-1 text-sm text-white/70">Make one that&rsquo;s all yours with <b className="text-acid-light">Design your own</b>.</p>
      <button onClick={onClose} className="absolute right-2 top-2 rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Hide tip"><X size={16} /></button>
    </div>
  )
}

export default function Layout() {
  const { items, setOpen } = useCart()
  const { settings } = useSettings()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  const [tipOff, setTipOff] = useState(false)
  useEffect(() => { setMenu(false); setTipOff(false); window.scrollTo(0, 0) }, [loc.pathname])
  usePageMeta(loc.pathname)
  // Someone opened a shared design link: light up "Design your own" until they use it or close the tip.
  const beacon = loc.pathname.startsWith('/d/') && !tipOff
  // Some pages swap the moving top bar for their own line (owner, 23 Nov 2026).
  const topLine = settings.announcement || TAGLINE
  const count = cartCount(items)
  const { account, ready } = useAccount()
  useEffect(() => { if (ready) syncPoints(!!account) }, [ready, account?.id])

  return (
    <div className="flex min-h-screen flex-col">
      <div className="overflow-hidden bg-black py-2 font-ticker text-[11px] uppercase tracking-[.12em] text-white">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex items-center gap-2"><Sparkles size={12} className="text-acid-light" />{i % 2 ? BRAND_LINE : topLine}</span>
          ))}
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4">
          <Logo header />
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => {
              const lit = beacon && l.to === '/design'
              return (
                <span key={l.to} className="relative">
                  <NavLink to={l.to} className={({ isActive }) => cx('block whitespace-nowrap px-2 py-2 text-xs font-semibold uppercase tracking-[.12em] transition lg:px-4 lg:tracking-[.18em]', isActive ? 'text-acid' : 'text-black hover:text-acid', lit && 'beacon')}>
                    {l.label}
                  </NavLink>
                  {lit && <DesignTip onClose={() => setTipOff(true)} align="center" />}
                </span>
              )
            })}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Signed in, the points counter links to the account too, so phones skip the account icon. */}
            <PointsBin />
            {account ? (
              <Link to="/account" className="hidden rounded-full p-2 hover:bg-ink-800 sm:block sm:p-2.5" title={`My account (${account.email})`} aria-label="My account">
                <User size={20} />
              </Link>
            ) : (
              <Link to="/signin" className="hidden px-2 text-xs font-semibold uppercase tracking-[.18em] hover:text-acid sm:block">Sign in</Link>
            )}
            <SoundToggle className="rounded-full p-2 sm:p-2.5 hover:bg-ink-800" />
            <button onClick={() => setOpen(true)} className="relative rounded-full p-2 sm:p-2.5 hover:bg-ink-800" aria-label="Open cart">
              <ShoppingBag size={20} />
              {count > 0 && (
                <Tick value={count} className="absolute -right-0.5 -top-0.5"><span className="grid h-5 min-w-5 place-items-center rounded-full bg-acid px-1 text-[11px] font-bold text-white">{count}</span></Tick>
              )}
            </button>
            <span className="relative md:hidden">
              <button className={cx('rounded-full p-2 sm:p-2.5 hover:bg-ink-800', beacon && !menu && 'beacon')} onClick={() => setMenu(!menu)} aria-label="Menu">
                {menu ? <X size={20} /> : <Menu size={20} />}
              </button>
              {beacon && !menu && <DesignTip onClose={() => setTipOff(true)} align="right" />}
            </span>
          </div>
        </div>
        {menu && (
          <nav className="border-t border-ink-800 px-4 py-3 md:hidden">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={cx('block rounded-xl px-3 py-3 font-medium hover:bg-ink-800', beacon && l.to === '/design' && 'beacon')}>{l.label}</NavLink>
            ))}
          </nav>
        )}
      </header>

      <TopProgress />
      <main key={loc.pathname} className="relative flex-1 animate-page"><Suspense fallback={<RouteProgress />}><Outlet /></Suspense></main>
      <Pirogue />
      <PointsFx />
      <HuntCoin />

      <footer className="mt-24 bg-black text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-3 max-w-xs text-sm text-white/60">Streetwear for the bold, from Smuggler&rsquo;s Paradise in Trinidad and Tobago. Custom designs made to order, ready 5 work days after payment is made.</p>
            <p {...huntSpot('footer-tagline')} className="mt-4 w-max max-w-full font-pirate text-2xl text-white">{TAGLINE}</p>
          </div>
          <div className="text-sm">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[.2em] text-acid-light md:mb-2">Shop</p>
            <ul className="text-white/60">
              {links.filter((l) => l.to !== '/faq').map((l) => <li key={l.to}><Link className={FOOT_LINK} to={l.to}>{l.label}</Link></li>)}
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[.2em] text-acid-light md:mb-2">Help</p>
            <ul className="text-white/60">
              {HELP_LINKS.map((l) => <li key={l.to}><Link className={FOOT_LINK} to={l.to}>{l.label}</Link></li>)}
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[.2em] text-acid-light md:mb-2">Get in touch</p>
            <a {...huntSpot('footer-whatsapp')} href={WHATSAPP_CHAT} target="_blank" rel="noreferrer"
              className="my-2 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-white">
              <WhatsAppIcon size={18} /> Chat on WhatsApp
            </a>
            <a className={FOOT_CONTACT} href={PHONE_HREF}><Phone size={16} /> {PHONE}</a>
            <a className={cx(FOOT_CONTACT, 'max-w-full break-all')} href={EMAIL_HREF}><Mail size={16} className="shrink-0" /> {EMAIL}</a>
            <a {...huntSpot('footer-instagram')} className={FOOT_CONTACT} href={INSTAGRAM} target="_blank" rel="noreferrer"><Instagram size={16} /> Instagram @smugglerparadise</a>
            <a className={FOOT_CONTACT} href={TIKTOK} target="_blank" rel="noreferrer"><TikTokIcon size={16} /> TikTok @smugglerparadise</a>
            <a href={settings.community_url || COMMUNITY} target="_blank" rel="noreferrer"
              className="mt-3 flex w-max max-w-full items-center gap-2 py-2 font-semibold text-acid-light underline decoration-2 underline-offset-4 hover:text-white">
              <WhatsAppIcon size={16} /> Join the {COMMUNITY_NAME} &rarr;
            </a>
            <SfxToggle className="mt-3 text-white/60 hover:text-white" />
            {/* The daily Contraband hunt lives here, so it's on every page without crowding the homepage hero. */}
            <TreasureMap className="mt-5" />
          </div>
        </div>
        {Date.now() < TEMP_LINK_UNTIL && (
          <div className="border-t border-white/10 px-4 py-4 text-center">
            <a href={TEMP_LINK} target="_blank" rel="noreferrer"
              className="inline-flex max-w-full items-center gap-2 py-2 text-sm font-semibold text-acid-light underline decoration-2 underline-offset-4 hover:text-white">
              <Download size={16} className="shrink-0" /> Download the files on WeTransfer &rarr;
            </a>
          </div>
        )}
        <p className="border-t border-white/10 py-5 text-center text-xs text-white/40">© {new Date().getFullYear()} {settings.store_name}. All rights reserved.{DEMO && ' · Demo mode: data stays in this browser'}
          {/* One of the Archive's 3 quiet links (pages/Archive.tsx). Keep it low-key. */}
          {' · '}<Link to="/archive" className="hover:text-white">Archive</Link>
        </p>
      </footer>

      <CartDrawer />
    </div>
  )
}
