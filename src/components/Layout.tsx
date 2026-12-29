import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { READY_TIME } from '../lib/constants'
import { pageView } from '../lib/analytics'
import { maybeLoadPush } from '../lib/push'
import { Suspense, useEffect, useState } from 'react'
import { ArrowRight, ArrowUp, Instagram, Mail, Menu, Phone, ShoppingBag, X, Sparkles, User } from 'lucide-react'
import { useAccount } from '../lib/auth'
import { useCart, cartCount } from '../store/cart'
import { useSettings } from '../lib/settings'
import { DEMO } from '../lib/supabase'
import { cx } from '../lib/format'
import { CartDrawer } from './CartDrawer'
import { ArchWordmark, RiseFooter, depth, phase } from './RiseFooter'
import { Pirogue } from './Pirogue'
import { PointsBin, PointsFx } from './Points'
import { syncPoints } from '../lib/points'
import { HuntCoin, TreasureMap } from './Contraband'
import { huntSpot } from '../lib/contraband'
import { SoundToggle } from './Intro'
import { TikTokIcon, WhatsAppIcon } from './icons'
import { BRAND_LINE, COMMUNITY, COMMUNITY_NAME, EMAIL, EMAIL_HREF, INSTAGRAM, PHONE, PHONE_HREF, TAGLINE, TIKTOK, WHATSAPP_CHAT } from '../lib/brand'
import { usePageMeta } from '../lib/usePageMeta'
import { useFooterFit } from '../lib/useFooterFit'
import { RouteProgress, SfxToggle, Tick, TopProgress } from './Feedback'

const HELP_LINKS = [
  { to: '/faq', label: 'FAQ' },
  { to: '/returns', label: 'Return policy' },
  { to: '/terms', label: 'Terms of service' },
  { to: '/privacy', label: 'Privacy policy' },
]

// Footer links are 44px tall on phones (a comfortable tap), and tighten up from tablet size.
const FOOT_LINK = 'block w-max py-1.5 hover:text-white md:py-1'
const FOOT_CONTACT = 'flex w-max items-center gap-2 py-2 text-white/60 hover:text-white md:py-1.5'

/** The phone menu: every part of the site, each with a short line on what it is. */
const PHONE_MENU = [
  { to: '/shop', label: 'Shop', note: 'Every design, ready to add to your bag' },
  { to: '/design', label: 'Customs', note: 'Design your own tee, front and back' },
  { to: '/character', label: 'Main Character', note: 'Get drawn into Smuggler World on a tee' },
  { to: '/#story', label: 'Our story', note: 'The brand codes and who we are' },
  { to: '/track', label: 'Track my order', note: 'Follow each step with your order code' },
  { to: '/faq', label: 'FAQ', note: 'Delivery, payment, sizes and returns' },
]

const links = [
  { to: '/shop', label: 'Shop' },
  { to: '/character', label: 'Main Character' },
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
  const bagOpen = useCart((st) => st.open)
  // The top line stops while a pointer rests on it, and a tap pauses or restarts it (audit ticket 24).
  const [hover, setHover] = useState(false)
  const [held, setHeld] = useState(false)
  const { settings } = useSettings()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  const [tipOff, setTipOff] = useState(false)
  useEffect(() => { setMenu(false); setTipOff(false); window.scrollTo(0, 0) }, [loc.pathname])
  usePageMeta(loc.pathname)
  // Someone opened a shared design link: light up "Design your own" until they use it or close the tip.
  const beacon = loc.pathname.startsWith('/d/') && !tipOff
  // Some pages swap the moving top bar for their own line (owner, 23 Nov 2026).
  const topLine = loc.pathname.startsWith('/character') ? 'Place your order. It only takes 5 minutes if your pictures are ready.' : settings.announcement || TAGLINE
  const count = cartCount(items)
  useEffect(() => { pageView(loc.pathname); maybeLoadPush(loc.pathname, useCart.getState().open) }, [loc.pathname])
  const { account, ready } = useAccount()
  useEffect(() => { if (ready) syncPoints(!!account) }, [ready, account?.id])

  return (
    <div className="flex min-h-screen flex-col">
      <div className="cursor-default overflow-hidden bg-black py-2 text-[11px] font-semibold uppercase tracking-[.25em] text-white"
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onClick={() => setHeld((h) => !h)}
        title={held ? 'Tap to start the banner again' : 'Tap to pause the banner'}>
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap" style={{ animationPlayState: hover || held ? 'paused' : 'running' }}>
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
          // Phones: every section of the site in one menu, each with a line on what it is (owner, 28 Dec 2026).
          <nav className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-ink-800 bg-white px-4 pb-6 pt-2 md:hidden">
            <ul>
              {PHONE_MENU.map((l) => (
                <li key={l.to} className="border-b border-ink-800">
                  <NavLink to={l.to} onClick={() => setMenu(false)} className={({ isActive }) => cx('flex items-center justify-between gap-3 px-1 py-3.5', isActive && l.to !== '/#story' && 'text-acid', beacon && l.to === '/design' && 'beacon')}>
                    <span>
                      <span className="block font-poster text-xl uppercase leading-none tracking-wide">{l.label}</span>
                      <span className="mt-1 block text-xs text-ink-400">{l.note}</span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-ink-400" />
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-5 grid gap-2">
              <Link to={account ? '/account' : '/signin'} onClick={() => setMenu(false)} className="flex h-12 items-center justify-center gap-2 rounded-full border border-black text-sm font-semibold">
                <User size={16} /> {account ? 'My account' : 'Sign in'}
              </Link>
              <a href={WHATSAPP_CHAT} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-bold text-black">
                <WhatsAppIcon size={18} /> Chat on WhatsApp
              </a>
              <a href={settings.community_url || COMMUNITY} target="_blank" rel="noreferrer" className="py-2 text-center text-xs font-semibold uppercase tracking-[.18em] text-ink-400">Join the {COMMUNITY_NAME}</a>
            </div>
          </nav>
        )}
      </header>

      <TopProgress />
      <main key={loc.pathname} className="relative flex-1 animate-page"><Suspense fallback={<RouteProgress />}><Outlet /></Suspense></main>
      {/* The boat stays off the pages where people are choosing and paying (Main Character included: it sat over the text), and away from the open bag (audit ticket 19). */}
      {!bagOpen && !/^\/(shop|checkout|order|character)(\/|$)/.test(loc.pathname) && <Pirogue />}
      <PointsFx />
      <HuntCoin />

      {/* Rises into place as you scroll down; pieces teleport in; the glow follows the mouse (components/RiseFooter). */}
      <RiseFooter className="mt-24">
        <FooterBody />
      </RiseFooter>

      <CartDrawer />
    </div>
  )
}

/**
 * What's inside the footer. On computers it fits the screen (lib/useFooterFit): the row of columns sits on top of the
 * big wordmark and drops into the free space above it, titles level along its top, the wordmark takes whatever height is left, and on short windows
 * the "Get in touch" column hands Instagram, TikTok, the sound switch and the treasure map to the Shop and Help
 * columns, gliding them across. `data-flip` names every piece that glides; `data-move` is the column a piece moves to.
 * Phones keep the stacked footer.
 */
function FooterBody() {
  const { settings } = useSettings()
  const { ref, compact } = useFooterFit()

  // The pieces that change column. In the "Get in touch" column normally; under Shop (1) or Help (2) when compact.
  const moving = [
    { key: 'instagram', to: 1, first: true, node: <a {...huntSpot('footer-instagram')} {...phase(8)} className={FOOT_CONTACT} href={INSTAGRAM} target="_blank" rel="noreferrer"><Instagram size={16} /> Instagram @smugglerparadise</a> },
    { key: 'tiktok', to: 1, node: <a {...phase(9)} className={FOOT_CONTACT} href={TIKTOK} target="_blank" rel="noreferrer"><TikTokIcon size={16} /> TikTok @smugglerparadise</a> },
    { key: 'sound', to: 2, first: true, hide: true, node: <div {...phase(11)}><SfxToggle className={cx('text-white/60 hover:text-white', !compact && 'mt-3')} /></div> },
    // The daily Contraband hunt lives here, so it's on every page without crowding the homepage hero.
    { key: 'treasure', to: 2, hide: true, node: <div {...phase(12)}><TreasureMap className="mt-5" /></div> },
  ]
  const piece = (m: (typeof moving)[number], here: boolean) => (
    <div key={m.key} data-flip={m.key} data-move={m.to} data-move-first={m.first ? '' : undefined}
      className={cx('flow-root', m.hide && 'max-md:hidden', here && m.first && 'pt-3')}>{m.node}</div>
  )
  const movedTo = (col: number) => compact ? moving.filter((m) => m.to === col).map((m) => piece(m, true)) : null

  return (
    <div ref={ref} className="footer-fit">
      <div aria-hidden className="footer-fit__space" />
      {/* Column titles sit level along the top, centred on the logo's height (owner, 28 Dec 2026); the shorter columns
          leave their spare room below. */}
      <div data-fit-cols className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-6 gap-y-6 px-4 pb-4 pt-10 md:grid-cols-4 md:items-start md:gap-8 md:pb-[clamp(1.25rem,4.5vh,3rem)] md:pt-[clamp(1.25rem,5vh,3.5rem)]">
        <div data-fit-col {...depth(3)} className="col-span-2 md:col-span-1">
          {/* Phones: the sound switch and the treasure map sit as two icons to the right of the logo. */}
          <div className="flex items-center justify-between gap-3">
            <div {...phase(0)} data-flip="logo" className="w-max"><Logo light /></div>
            <div {...phase(1)} className="flex items-center gap-2 md:hidden">
              <SfxToggle compact className="grid h-11 !w-11 place-items-center rounded-full text-white/80 ring-1 ring-white/20 hover:text-white" />
              <TreasureMap compact />
            </div>
          </div>
          <p {...phase(1)} data-flip="blurb" className="mt-3 max-w-xs text-sm text-white/60">Streetwear for the bold, from Smuggler&rsquo;s Paradise in Trinidad and Tobago. Custom designs made to order, {READY_TIME}.</p>
          <p {...huntSpot('footer-tagline')} {...phase(2)} data-flip="tagline" className="mt-4 w-max max-w-full font-pirate text-2xl text-white">{TAGLINE}</p>
        </div>
        <div data-fit-col {...depth(5)} className="text-sm">
          <p {...phase(2)} data-flip="shop" className="mb-1 text-xs font-semibold uppercase tracking-[.2em] text-acid-light md:mb-2 md:flex md:h-10 md:items-center">Shop</p>
          <ul className="text-white/60">
            {links.filter((l) => l.to !== '/faq').map((l, i) => <li key={l.to} {...phase(3 + i)} data-flip={`shop-${l.to}`}><Link className={FOOT_LINK} to={l.to}>{l.label}</Link></li>)}
          </ul>
          {movedTo(1)}
        </div>
        <div data-fit-col {...depth(7)} className="text-sm">
          <p {...phase(3)} data-flip="help" className="mb-1 text-xs font-semibold uppercase tracking-[.2em] text-acid-light md:mb-2 md:flex md:h-10 md:items-center">Help</p>
          <ul className="text-white/60">
            {HELP_LINKS.map((l, i) => <li key={l.to} {...phase(4 + i)} data-flip={`help-${l.to}`}><Link className={FOOT_LINK} to={l.to}>{l.label}</Link></li>)}
          </ul>
          {movedTo(2)}
        </div>
        <div data-fit-col {...depth(9)} className="col-span-2 text-sm md:col-span-1">
          <p {...phase(4)} data-flip="touch" className="mb-2 hidden text-xs font-semibold uppercase tracking-[.2em] text-acid-light md:flex md:h-10 md:items-center">Get in touch</p>
          <div {...phase(5)} data-flip="whatsapp" className="w-max">
            <a {...huntSpot('footer-whatsapp')} href={WHATSAPP_CHAT} target="_blank" rel="noreferrer"
              className="mb-1 inline-flex items-center gap-2 rounded-full bg-[#25D366] md:my-2 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-white">
              <WhatsAppIcon size={18} /> Chat on WhatsApp
            </a>
          </div>
          <a {...phase(6)} data-flip="phone" className={FOOT_CONTACT} href={PHONE_HREF}><Phone size={16} /> {PHONE}</a>
          <a {...phase(7)} data-flip="email" className={cx(FOOT_CONTACT, 'max-w-full break-all')} href={EMAIL_HREF}><Mail size={16} className="shrink-0" /> {EMAIL}</a>
          {!compact && moving.slice(0, 2).map((m) => piece(m, false))}
          <a {...phase(10)} data-flip="community" href={settings.community_url || COMMUNITY} target="_blank" rel="noreferrer"
            className="mt-1 flex w-max max-w-full items-center gap-2 py-2 font-semibold text-white underline md:mt-3 md:text-acid-light decoration-2 underline-offset-4 hover:text-white">
            <WhatsAppIcon size={16} /> Join the {COMMUNITY_NAME} &rarr;
          </a>
          {!compact && moving.slice(2).map((m) => piece(m, false))}
        </div>
      </div>
      {/* The big name sits in the glow, like a signature at the bottom of the page. */}
      <div data-fit-word {...depth(-5)} className="px-4"><div {...phase(13)}><ArchWordmark /></div></div>
      <p data-fit-foot {...phase(14)} className="relative pb-4 pt-2 text-center text-xs text-white/70 md:py-[clamp(.75rem,2.2vh,1.25rem)]">© {new Date().getFullYear()} {settings.store_name}. All rights reserved.{DEMO && ' · Demo mode: data stays in this browser'}</p>
    </div>
  )
}
