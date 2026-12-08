// The SMUGPARA COMMAND app shell: top bar, bottom nav on phones, collapsible sidebar on tablet/desktop.
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronsLeft, ChevronsRight, ExternalLink, Home, LogOut, Menu, MoreHorizontal, Package, Shirt, Users, X, Globe, Layers, BarChart3, BadgePercent, Settings, PlugZap, Palette, MessageCircle, Coins, Map, LifeBuoy } from 'lucide-react'
import { adminSignOut } from '../../../lib/api'
import { DEMO } from '../../../lib/supabase'
import { cx } from '../../../lib/format'
import { useAccount } from '../../../lib/auth'
import { useCommand, useNotes } from './data'

export function Wordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className="flex flex-col items-center leading-none">
      <span className={cx('font-gothic text-cmd-coral drop-shadow-[0_2px_12px_rgba(255,94,91,.35)]', size === 'sm' && 'text-2xl', size === 'md' && 'text-[34px]', size === 'lg' && 'text-6xl')}>SmugPara</span>
      <span className={cx('mt-1 font-semibold uppercase text-cmd-ivory/90', size === 'lg' ? 'text-xs tracking-[.5em]' : 'text-[8.5px] tracking-[.42em]')}>Admin Dashboard</span>
    </span>
  )
}

const PRIMARY = [
  { to: '/admin', label: 'Home', icon: Home, end: true },
  { to: '/admin/orders', label: 'Orders', icon: Package },
  { to: '/admin/products', label: 'Products', icon: Shirt },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/more', label: 'More', icon: MoreHorizontal },
]
export const MORE = [
  { to: '/admin/website', label: 'Website Control', icon: Globe, blurb: 'Announcement bar, hero banner, featured tees' },
  { to: '/admin/drops', label: 'Collections & Drops', icon: Layers, blurb: 'Limited drops, sale windows, collections' },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, blurb: 'Revenue, best sellers, customers' },
  { to: '/admin/discounts', label: 'Discounts & Promotions', icon: BadgePercent, blurb: 'Promo codes and who used them' },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell, blurb: 'Orders to act on, drops closing' },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings, blurb: 'Prices, delivery, payment instructions' },
  { to: '/admin/connection', label: 'Connection & Help', icon: PlugZap, blurb: 'Database health, last sync, how-tos' },
  { to: '/admin/designs', label: 'Custom Designs', icon: Palette, blurb: 'Every customer-built tee' },
  { to: '/admin/whatsapp', label: 'WhatsApp Orders', icon: MessageCircle, blurb: 'Character tee leads' },
  { to: '/admin/rewards', label: 'Rewards', icon: Coins, blurb: 'Paradise Points and reward codes' },
  { to: '/admin/contraband', label: 'Contraband Hunt', icon: Map, blurb: 'The hidden coin game' },
]

function ConnDot() {
  const { conn, lastSync } = useCommand()
  const map = { live: ['bg-emerald-400', 'Live'], demo: ['bg-amber-400', 'Demo data'], error: ['bg-cmd-coral', 'Offline'], connecting: ['bg-cmd-grey animate-pulse', 'Connecting'] } as const
  const [dot, word] = map[conn]
  return (
    <Link to="/admin/connection" title={lastSync ? `Last sync ${lastSync.toLocaleTimeString()}` : word} className="flex items-center gap-1.5 rounded-full border border-cmd-line bg-black/40 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-cmd-ivory/80">
      <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />{word}
    </Link>
  )
}

function Profile() {
  const { account } = useAccount()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [open])
  const { conn } = useCommand()
  const who = account?.email ?? (DEMO ? 'Demo owner' : 'Owner')
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Administrator profile" className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 border-cmd-line bg-cmd-char">
        <img src="/brand/logo-mark-white.svg" alt="" className="h-6" />
        <span className={cx('absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-cmd-black', conn === 'live' ? 'bg-emerald-400' : conn === 'demo' ? 'bg-amber-400' : 'bg-cmd-coral')} />
      </button>
      {open && (
        <div className="cmd-panel absolute right-0 top-12 z-50 w-60 p-2 animate-page">
          <p className="px-3 pb-2 pt-1 text-xs text-cmd-grey">Signed in as<br /><span className="font-semibold text-cmd-ivory">{who}</span></p>
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-white/5"><ExternalLink size={15} /> View smugpara.com</a>
          <Link to="/admin/connection" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-white/5"><LifeBuoy size={15} /> Connection & help</Link>
          <button onClick={async () => { await adminSignOut(); nav('/') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-cmd-coral hover:bg-white/5"><LogOut size={15} /> Sign out</button>
        </div>
      )}
    </div>
  )
}

function BellBtn() {
  const { unread } = useNotes()
  return (
    <Link to="/admin/notifications" aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} className="relative grid h-10 w-10 place-items-center rounded-full text-cmd-ivory hover:bg-white/5">
      <Bell size={22} />
      {unread > 0 && <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-cmd-coral px-1 text-[10px] font-bold text-cmd-black">{unread > 9 ? '9+' : unread}</span>}
    </Link>
  )
}

const navCls = (active: boolean, collapsed: boolean) => cx(
  'group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition',
  active ? 'bg-cmd-coral/10 text-cmd-coral' : 'text-cmd-ivory/75 hover:bg-white/5 hover:text-cmd-ivory',
  collapsed && 'justify-center px-0',
)

export default function Shell() {
  const loc = useLocation()
  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('cmd.sidebar') === 'min')
  useEffect(() => { localStorage.setItem('cmd.sidebar', collapsed ? 'min' : 'full') }, [collapsed])
  useEffect(() => { setDrawer(false); window.scrollTo(0, 0) }, [loc.pathname])
  const moreActive = MORE.some((m) => loc.pathname.startsWith(m.to)) || loc.pathname === '/admin/more'

  const sideLinks = (mini: boolean) => (
    <>
      {PRIMARY.slice(0, 4).map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} title={mini ? n.label : undefined} className={({ isActive }) => navCls(isActive, mini)}>
          {({ isActive }) => <>{isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-cmd-coral" />}<n.icon size={19} />{!mini && n.label}</>}
        </NavLink>
      ))}
      <p className={cx('px-3 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-[.25em] text-cmd-grey', mini && 'sr-only')}>Operations</p>
      {MORE.map((n) => (
        <NavLink key={n.to} to={n.to} title={mini ? n.label : undefined} className={({ isActive }) => navCls(isActive, mini)}>
          {({ isActive }) => <>{isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-cmd-coral" />}<n.icon size={18} />{!mini && n.label}</>}
        </NavLink>
      ))}
    </>
  )

  return (
    <div className="cmd">
      {/* Sidebar: tablet and desktop */}
      <aside className={cx('fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-cmd-line bg-[#0d0d0d] transition-[width] md:flex', collapsed ? 'w-[72px]' : 'w-64')}>
        <div className={cx('flex h-20 items-center border-b border-cmd-line', collapsed ? 'justify-center' : 'px-5')}>
          {collapsed ? <span className="font-gothic text-3xl text-cmd-coral">SP</span> : <Link to="/admin"><Wordmark size="sm" /></Link>}
        </div>
        <nav className="cmd-scroll flex-1 space-y-0.5 overflow-y-auto p-3">{sideLinks(collapsed)}</nav>
        <button onClick={() => setCollapsed(!collapsed)} className="flex items-center gap-2 border-t border-cmd-line px-5 py-3 text-xs text-cmd-grey hover:text-cmd-ivory" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <ChevronsRight size={16} className="mx-auto" /> : <><ChevronsLeft size={16} /> Collapse</>}
        </button>
      </aside>

      {/* Phone drawer (menu button) */}
      {drawer && (
        <div className="fixed inset-0 z-[55] bg-black/70 md:hidden" onClick={() => setDrawer(false)}>
          <aside onClick={(e) => e.stopPropagation()} className="h-full w-72 overflow-y-auto border-r border-cmd-line bg-[#0d0d0d] p-3 animate-page">
            <div className="mb-3 flex items-center justify-between px-2 py-2">
              <Wordmark size="sm" />
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="rounded-lg p-2 text-cmd-grey hover:bg-white/5"><X size={20} /></button>
            </div>
            <nav className="space-y-0.5">{sideLinks(false)}</nav>
          </aside>
        </div>
      )}

      <div className={cx('transition-[padding]', collapsed ? 'md:pl-[72px]' : 'md:pl-64')}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-cmd-line bg-cmd-black/85 backdrop-blur-md">
          <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-2 px-3 sm:px-6">
            <button onClick={() => setDrawer(true)} aria-label="Menu" className="grid h-10 w-10 place-items-center rounded-full text-cmd-ivory hover:bg-white/5 md:hidden"><Menu size={24} /></button>
            <div className="hidden md:block"><ConnDot /></div>
            <Link to="/admin" className="absolute left-1/2 -translate-x-1/2 md:hidden"><Wordmark size="sm" /></Link>
            <div className="ml-auto flex items-center gap-1.5">
              <BellBtn />
              <Profile />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-32 pt-4 sm:px-6 md:pb-12 animate-page" key={loc.pathname}>
          <Outlet />
        </main>
      </div>

      {/* Bottom nav: phones */}
      <nav className="cmd-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-cmd-line bg-[#0b0b0b]/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5">
          {PRIMARY.map((n) => {
            const active = n.to === '/admin/more' ? moreActive : n.end ? loc.pathname === '/admin' || loc.pathname === '/admin/' : loc.pathname.startsWith(n.to)
            return (
              <Link key={n.to} to={n.to} className={cx('relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium', active ? 'text-cmd-coral' : 'text-cmd-ivory/70')}>
                {active && <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-cmd-coral" />}
                <n.icon size={22} strokeWidth={active ? 2.4 : 1.8} />
                {n.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

/** Older admin pages, re-coloured for the dark app. */
export function Legacy({ children }: { children: React.ReactNode }) {
  return <div className="cmd-legacy">{children}</div>
}
