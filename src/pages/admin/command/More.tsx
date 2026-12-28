// MORE, NOTIFICATIONS and CONNECTION & HELP.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BadgeCheck, Bell, CheckCircle2, ChevronRight, CircleDollarSign, Clock, ExternalLink, Package, RefreshCw, ShoppingBag, Truck, XCircle } from 'lucide-react'
import { supabase, DEMO, SUPABASE_ERROR } from '../../../lib/supabase'
import { resetDemo } from '../../../lib/api'
import { cx } from '../../../lib/format'
import { MORE } from './Shell'
import { useCommand, useNotes, markSeen, refresh, ago, seenAt, type Note } from './data'
import { Btn, EmptyState, PageHero, Panel, Pill, SectionTitle, Toggle } from './ui'

export default function More() {
  const { conn, lastSync } = useCommand()
  return (
    <div>
      <PageHero title="More" sub="The business behind paradise" image="/products/bonnie-and-clyde-black-front.jpg" imagePos="85% 40%" />
      <Link to="/admin/connection" className="cmd-panel mb-4 flex items-center gap-3 p-3.5 hover:border-cmd-grey">
        <span className={cx('h-2.5 w-2.5 rounded-full', conn === 'live' ? 'bg-emerald-400' : conn === 'demo' ? 'bg-amber-400' : 'bg-cmd-coral')} />
        <span className="flex-1 text-sm"><b>{conn === 'live' ? 'Connected to smugpara.com' : conn === 'demo' ? 'Demo mode' : conn === 'error' ? 'Connection problem' : 'Connecting…'}</b>{lastSync && <span className="text-cmd-grey"> · last sync {lastSync.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>}</span>
        <ChevronRight size={18} className="text-cmd-grey" />
      </Link>
      <div className="grid gap-2 sm:grid-cols-2">
        {MORE.map((m) => (
          <Link key={m.to} to={m.to} className="cmd-panel flex items-center gap-3 p-3.5 transition hover:border-cmd-grey">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-cmd-line bg-black/40 text-cmd-coral"><m.icon size={20} /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{m.label}</span><span className="block truncate text-xs text-cmd-grey">{m.blurb}</span></span>
            <ChevronRight size={18} className="text-cmd-grey" />
          </Link>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
const ICON: Record<Note['kind'], typeof Bell> = { order: ShoppingBag, payment: CircleDollarSign, fulfil: Truck, proof: Package, drop: Clock, sync: AlertTriangle }

export function Notifications() {
  const { notes } = useNotes()
  const [seen] = useState(seenAt)
  const [sound, setSound] = useState(() => localStorage.getItem('cmd.sound') !== 'off')
  useEffect(() => { const t = setTimeout(markSeen, 800); return () => clearTimeout(t) }, [notes.length])
  return (
    <div className="space-y-4">
      <PageHero title="Alerts" sub="What needs you now" image="/products/air-drip-v2-front.jpg" imagePos="85% 40%" />
      {notes.length === 0 ? <EmptyState title="All clear">New orders, payments to chase, orders to fulfil and drops about to close show up here.</EmptyState> : (
        <div className="space-y-2">
          {notes.map((n) => {
            const I = ICON[n.kind]
            const fresh = new Date(n.at).getTime() > seen
            return (
              <Link key={n.id} to={n.to} className={cx('cmd-panel flex items-center gap-3 p-3 hover:border-cmd-grey', fresh && '!border-cmd-coral/50')}>
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full', n.kind === 'sync' ? 'bg-cmd-coral/15 text-cmd-coral' : 'bg-cmd-blue/10 text-cmd-blue')}><I size={18} /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{n.title}</span><span className="block truncate text-xs text-cmd-grey">{n.body}</span></span>
                <span className="shrink-0 text-right text-[11px] text-cmd-grey">{ago(n.at)}{fresh && <span className="mt-1 block"><Pill tone="coral">New</Pill></span>}</span>
              </Link>
            )
          })}
        </div>
      )}
      <Panel className="space-y-2 p-4">
        <SectionTitle>Preferences</SectionTitle>
        <Toggle on={sound} onChange={(v) => { setSound(v); localStorage.setItem('cmd.sound', v ? 'on' : 'off') }} label="Sound for new orders" hint="Plays a chime while Command is open (this device)" />
        <p className="text-xs text-cmd-grey">Alerts are worked out live from your orders and drops while Command is open. Phone push alerts when Command is closed would need a push service set up (the site already loads OneSignal for customers); ask Claude to connect it.</p>
      </Panel>
    </div>
  )
}

// ---------------------------------------------------------------------------
type Check = { name: string; ok: boolean | null; detail: string }

export function Connection() {
  const { conn, lastSync, error, orders, products } = useCommand()
  const [checks, setChecks] = useState<Check[] | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setBusy(true)
    await refresh()
    if (DEMO || !supabase) {
      setChecks([{ name: 'Database', ok: null, detail: SUPABASE_ERROR ?? 'Not connected: this copy has no Supabase keys, so it runs on sample data in this browser.' }])
      setBusy(false); return
    }
    const t = async (name: string, table: string, cols = '*', ok = 'Readable'): Promise<Check> => {
      const { error: e, count } = await supabase!.from(table).select(cols, { count: 'exact', head: true })
      return { name, ok: !e, detail: e ? e.message : `${ok}${count !== null ? ` · ${count} rows` : ''}` }
    }
    const { data: admin } = await supabase.rpc('is_admin')
    const out = await Promise.all([
      t('Orders', 'orders'), t('Order items', 'order_items'), t('Products', 'products'), t('Settings', 'settings'),
      t('Promo codes', 'promo_codes'), t('WhatsApp leads', 'whatsapp_leads'),
      t('Hero banner fields', 'settings', 'hero_enabled', 'Installed'),
    ])
    const hero = out[out.length - 1]
    if (!hero.ok) hero.detail = 'Not installed yet: run supabase/2026-12-08-hero-banner.sql (Website Control shows how).'
    setChecks([{ name: 'Admin access', ok: !!admin, detail: admin ? 'Signed in as a shop admin' : 'This account is not on the admins list' }, ...out])
    setBusy(false)
  }
  useEffect(() => { run() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const icon = (ok: boolean | null) => ok === null ? <AlertTriangle size={17} className="text-amber-300" /> : ok ? <CheckCircle2 size={17} className="text-emerald-400" /> : <XCircle size={17} className="text-cmd-coral" />

  return (
    <div className="space-y-5">
      <PageHero title="Connection" sub="Health · sync · help" image="/products/board-brothers-v1-front.jpg" imagePos="85% 40%" />
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-display text-lg font-bold">
              <span className={cx('h-2.5 w-2.5 rounded-full', conn === 'live' ? 'bg-emerald-400' : conn === 'demo' ? 'bg-amber-400' : 'bg-cmd-coral')} />
              {conn === 'live' ? 'Connected' : conn === 'demo' ? 'Demo mode' : conn === 'error' ? 'Offline' : 'Connecting'}
            </p>
            <p className="text-sm text-cmd-grey">{lastSync ? `Last successful sync ${lastSync.toLocaleString()}` : 'Not synced yet'} · {orders?.length ?? 0} orders · {products?.length ?? 0} products</p>
            {error && <p className="mt-1 text-sm text-cmd-coral">{error}</p>}
          </div>
          <Btn tone="outline" busy={busy} onClick={run}><RefreshCw size={15} /> Check again</Btn>
        </div>
        <div className="mt-4 divide-y divide-cmd-line rounded-[10px] border border-cmd-line">
          {(checks ?? []).map((c) => (
            <div key={c.name} className="flex items-start gap-3 p-3 text-sm">{icon(c.ok)}<span className="w-36 shrink-0 font-medium">{c.name}</span><span className="text-cmd-ivory/75">{c.detail}</span></div>
          ))}
          {!checks && <p className="p-3 text-sm text-cmd-grey">Checking…</p>}
        </div>
        {DEMO && <div className="mt-3 flex justify-end"><Btn tone="danger" size="sm" onClick={() => confirm('Reset all demo data in this browser?') && resetDemo()}>Reset demo data</Btn></div>}
      </Panel>

      <Panel className="space-y-3 p-4 text-sm text-cmd-ivory/85">
        <SectionTitle>How Command connects</SectionTitle>
        <p><b>One source of truth.</b> Command reads and writes the same database as smugpara.com (Supabase). An order placed on the site appears here within seconds, and a price you save here is the price customers see.</p>
        <p><b>Security.</b> Only accounts on the shop&rsquo;s admins list can sign in. Every read and write is checked by the database&rsquo;s own rules, so customer details can&rsquo;t be reached from the public site. No secret keys are in the app: the public key it uses can only do what those rules allow.</p>
        <p><b>Shopify.</b> smugpara.com doesn&rsquo;t run on Shopify, and Command doesn&rsquo;t need it: products, orders, customers and codes all live in your own database. smugparadise.com doesn&rsquo;t currently point anywhere.</p>
      </Panel>

      <Panel id="analytics" className="scroll-mt-24 space-y-2 p-4 text-sm text-cmd-ivory/85">
        <SectionTitle>Not connected yet</SectionTitle>
        <Row title="Visits & conversion rate" body="Google Tag Manager (GTM-PRCB8WFB) is on every shop page and receives the buying steps (product views, add to bag, checkout, orders, WhatsApp taps). Google Analytics (G-LRHY5JW50Q) gets the visits and the same steps straight from the site; see them at analytics.google.com. Command doesn't show those numbers yet." />
        <Row title="Email / SMS sending" body="No sending service is connected, so messages open in your own WhatsApp or email. A service like Resend (free tier) would let Command send order emails itself." />
        <Row title="Stock counts" body="Tees are printed to order, so sizes are on or off rather than counted. Say if you want stock tracking for ready-made pieces." />
        <Row title="Phone push alerts" body="Alerts show while Command is open. Push to your phone when it's closed needs a push service set up." />
      </Panel>

      <Panel className="space-y-2 p-4 text-sm">
        <SectionTitle>Help</SectionTitle>
        <HelpLink to="/admin/products/new" label="Upload a new tee" body="Products → Add product → photos, name, price, sizes → Publish" />
        <HelpLink to="/admin/orders?f=unpaid" label="Process an order" body="Orders → open it → Mark as paid → Advance → add tracking" />
        <HelpLink to="/admin/website#hero" label="Change the home page banner" body="More → Website Control → Hero banner → Preview → Publish" />
        <HelpLink to="/admin/products?focus=price" label="Change a price" body="Products → pick the tee → Pricing → Save changes" />
        <HelpLink to="/admin/customers" label="Message a customer" body="Customers → pick one → Compose message → open in WhatsApp" />
        <a href="https://wa.me/message/AOEKBZDXW2VOE1" target="_blank" rel="noreferrer" className="flex items-center gap-2 pt-2 text-cmd-blue hover:underline">Brand WhatsApp <ExternalLink size={13} /></a>
      </Panel>
    </div>
  )
}

const Row = ({ title, body }: { title: string; body: string }) => (
  <div className="flex gap-3 rounded-[10px] border border-dashed border-cmd-line p-3"><BadgeCheck size={17} className="mt-0.5 shrink-0 text-cmd-blue" /><div><p className="font-semibold text-cmd-ivory">{title}</p><p className="text-cmd-grey">{body}</p></div></div>
)
const HelpLink = ({ to, label, body }: { to: string; label: string; body: string }) => (
  <Link to={to} className="flex items-center gap-3 rounded-[10px] border border-cmd-line p-3 hover:border-cmd-grey"><span className="flex-1"><span className="block font-semibold">{label}</span><span className="block text-xs text-cmd-grey">{body}</span></span><ChevronRight size={17} className="text-cmd-grey" /></Link>
)
