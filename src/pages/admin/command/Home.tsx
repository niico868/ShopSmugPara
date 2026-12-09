// HOME / COMMAND CENTRE
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, ChevronRight, Image, MessageSquare, MousePointer2, Package, Plus, ShoppingBag, Tag, TrendingUp, Users } from 'lucide-react'
import { money } from '../../../lib/format'
import { cx } from '../../../lib/format'
import { useCommand, useCustomers, periodRange, previous, inRange, counts, pctChange, series, ago, place, type PeriodId } from './data'
import { C, Delta, ListSkeleton, NotConnected, PayPill, Panel, SectionTitle, Skel, Spark, StatusPill, Eyebrow, EmptyState } from './ui'
import { ItemThumb } from './ItemThumb'

const HOME_PERIODS: { id: PeriodId; label: string }[] = [{ id: 'today', label: 'Today' }, { id: '7d', label: '7D' }, { id: '30d', label: '30D' }, { id: '90d', label: '90D' }]

export default function Home() {
  const { orders, conn } = useCommand()
  const customers = useCustomers(orders)
  const [pid, setPid] = useState<PeriodId>('30d')

  const k = useMemo(() => {
    if (!orders || !customers) return null
    const r = periodRange(pid), pr = previous(r)
    const sum = (rr: typeof r) => orders.filter((o) => counts(o) && inRange(o.created_at, rr)).reduce((s, o) => s + o.total, 0)
    const inR = orders.filter((o) => inRange(o.created_at, r))
    const inP = orders.filter((o) => inRange(o.created_at, pr))
    const today = sum(periodRange('today')), d7 = sum(periodRange('7d')), d30 = sum(periodRange('30d'))
    const newCust = customers.filter((c) => inRange(c.first, r)).length
    const newCustPrev = customers.filter((c) => inRange(c.first, pr)).length
    const returning = customers.filter((c) => c.count > 1).length
    return {
      r, today, d7, d30, rev: sum(r), revPct: pctChange(sum(r), sum(pr)), revSeries: series(orders, r),
      count: inR.filter(counts).length, countPct: pctChange(inR.filter(counts).length, inP.filter(counts).length),
      newOrders: inR.filter((o) => o.status === 'pending').length,
      processing: inR.filter((o) => ['confirmed', 'in_production', 'ready', 'shipped'].includes(o.status)).length,
      fulfilled: inR.filter((o) => o.status === 'delivered').length,
      orderSeries: series(orders.map((o) => ({ ...o, total: 1 })), r),
      customers: customers.length, newCust, newCustPct: pctChange(newCust, newCustPrev), returning,
      repeatRate: customers.length ? (returning / customers.length) * 100 : 0,
    }
  }, [orders, customers, pid])

  const recent = orders?.slice(0, 5)

  return (
    <div className="space-y-7">
      {/* Hero banner */}
      <section className="relative -mx-4 overflow-hidden border-y border-cmd-line sm:mx-0 sm:rounded-2xl sm:border">
        <img src="/brand/mr-got-rich.png" alt="" className="absolute inset-y-0 right-0 h-full w-[62%] object-cover object-[50%_22%] opacity-90 sm:w-1/2" />
        <div className="cmd-grain absolute inset-0" />
        <div className="cmd-hero-fade absolute inset-0" />
        <div className="relative max-w-xl px-5 py-9 sm:px-9 sm:py-14">
          <Eyebrow className="text-cmd-blue">Smuggler&rsquo;s Paradise · Command centre</Eyebrow>
          <h1 className="mt-3 font-poster text-[30px] uppercase leading-[1.02] text-cmd-ivory sm:text-5xl">Your business.<br />Your territory.</h1>
          <span className="mt-4 block h-[3px] w-28 rounded-full bg-cmd-coral" />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[.3em] text-cmd-ivory/85">The Smuggler&rsquo;s Paradise command centre</p>
          <Link to="/admin/website" className="mt-6 inline-flex items-center gap-2 rounded-[10px] bg-cmd-coral px-4 py-2.5 text-xs font-bold uppercase tracking-[.14em] text-cmd-black hover:brightness-110">Manage your store <ArrowRight size={15} /></Link>
        </div>
      </section>

      {/* Analytics */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold sm:text-2xl">Performance</h2>
          <div className="flex rounded-[10px] border border-cmd-line bg-cmd-char p-0.5">
            {HOME_PERIODS.map((p) => (
              <button key={p.id} onClick={() => setPid(p.id)} className={cx('rounded-lg px-2.5 py-1 text-xs font-semibold transition', pid === p.id ? 'bg-cmd-coral text-cmd-black' : 'text-cmd-grey hover:text-cmd-ivory')}>{p.label}</button>
            ))}
          </div>
        </div>
        {!k ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skel key={i} className="h-40" />)}</div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Panel className="p-4">
              <p className="flex items-center gap-2 text-xs text-cmd-ivory/80"><BarChart3 size={15} className="text-cmd-blue" /> Total sales</p>
              <p className="mt-2 font-display text-xl font-bold sm:text-2xl">{money(k.rev)}</p>
              <Delta pct={k.revPct} />
              <Spark data={k.revSeries} color={C.blue} className="mt-2 h-9 w-full" />
              <MiniStats rows={[['Today', money(k.today)], ['7 days', money(k.d7)], ['30 days', money(k.d30)]]} />
            </Panel>
            <Panel className="p-4">
              <p className="flex items-center gap-2 text-xs text-cmd-ivory/80"><ShoppingBag size={15} className="text-cmd-coral" /> Orders</p>
              <p className="mt-2 font-display text-xl font-bold sm:text-2xl">{k.count}</p>
              <Delta pct={k.countPct} />
              <Spark data={k.orderSeries} color={C.coral} className="mt-2 h-9 w-full" />
              <MiniStats rows={[['New', k.newOrders], ['Processing', k.processing], ['Fulfilled', k.fulfilled]]} />
            </Panel>
            <Panel className="p-4">
              <p className="flex items-center gap-2 text-xs text-cmd-ivory/80"><MousePointer2 size={15} className="text-cmd-ivory" /> Conversion rate</p>
              <p className="mt-2 font-display text-xl font-bold text-cmd-grey sm:text-2xl">—</p>
              <div className="mt-2">
                <NotConnected title="Not connected">smugpara.com doesn&rsquo;t record store sessions yet, so conversion can&rsquo;t be worked out. <Link to="/admin/connection#analytics" className="text-cmd-blue underline">How to add it</Link></NotConnected>
              </div>
            </Panel>
            <Panel className="p-4">
              <p className="flex items-center gap-2 text-xs text-cmd-ivory/80"><Users size={15} className="text-cmd-cyan" /> Customers</p>
              <p className="mt-2 font-display text-xl font-bold sm:text-2xl">{k.customers}</p>
              <p className="text-xs text-cmd-grey">{k.newCust} new in period</p>
              <Delta pct={k.newCustPct} />
              <MiniStats rows={[['Returning', k.returning], ['Repeat rate', k.repeatRate.toFixed(1) + '%']]} />
            </Panel>
          </div>
        )}
        {conn === 'demo' && <p className="mt-2 text-xs text-amber-300/80">Demo mode: these figures come from sample orders saved in this browser, not your live shop.</p>}
      </section>

      {/* Recent orders */}
      <section>
        <SectionTitle action={<Link to="/admin/orders" className="flex items-center gap-1 text-sm font-semibold text-cmd-blue hover:underline">View all <ArrowRight size={15} /></Link>}>Recent orders</SectionTitle>
        {!recent ? <ListSkeleton rows={3} /> : recent.length === 0 ? (
          <EmptyState title="No orders yet">New orders from smugpara.com land here the moment they&rsquo;re placed.</EmptyState>
        ) : (
          <div className="space-y-2">
            {recent.map((o) => (
              <Link key={o.id} to={`/admin/orders/${o.id}`} className="cmd-panel flex items-center gap-3 p-2.5 pr-3 transition hover:border-cmd-grey">
                <ItemThumb item={o.items[0]} className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold text-cmd-ivory">#{o.code}</p>
                  <p className="truncate text-xs text-cmd-grey">{o.customer_name} · {ago(o.created_at)}{place(o.address) && o.fulfillment === 'delivery' ? ` · ${place(o.address)}` : o.fulfillment === 'pickup' ? ' · Pickup' : ''}</p>
                  <div className="mt-1 flex flex-wrap gap-1 sm:hidden"><PayPill s={o.payment_status} /><StatusPill s={o.status} /></div>
                </div>
                <div className="hidden gap-1.5 sm:flex"><PayPill s={o.payment_status} /><StatusPill s={o.status} /></div>
                <p className="w-24 text-right text-sm font-semibold">{money(o.total)}</p>
                <ChevronRight size={18} className="text-cmd-grey" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Quick actions */}
      <section>
        <SectionTitle>Quick actions</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Quick to="/admin/products/new" icon={Plus} label="Add new product" tone="coral" />
          <Quick to="/admin/products?focus=price" icon={Tag} label="Update prices" />
          <Quick to="/admin/website#hero" icon={Image} label="Manage hero banner" tone="blue" />
          <Quick to="/admin/orders" icon={Package} label="View orders" />
          <Quick to="/admin/customers/message" icon={MessageSquare} label="Message customers" />
          <Quick to="/admin/analytics" icon={TrendingUp} label="View analytics" />
        </div>
      </section>

      {/* Promo strip */}
      <a href="/" target="_blank" rel="noreferrer" className="relative -mx-4 block overflow-hidden border-y border-cmd-line sm:mx-0 sm:rounded-2xl sm:border">
        <div className="cmd-grain absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0b0b] via-cmd-black to-[#08161d]" />
        <div className="relative flex items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <p className="font-gothic text-3xl leading-none text-cmd-ivory sm:text-5xl">Faith Rewards <span className="text-cmd-coral">the Brave</span></p>
          <div className="flex shrink-0 flex-col items-center gap-1.5">
            <img src="/brand/logo-mark-white.svg" alt="" className="h-8 opacity-90" />
            <span className="text-[10px] font-semibold uppercase tracking-[.4em] text-cmd-ivory/80">smugpara.com</span>
          </div>
        </div>
      </a>
    </div>
  )
}

function Quick({ to, icon: I, label, tone }: { to: string; icon: typeof Plus; label: string; tone?: 'coral' | 'blue' }) {
  return (
    <Link to={to} className={cx('flex min-h-[64px] items-center gap-3 rounded-[12px] border px-3.5 py-3 text-sm font-medium transition active:scale-[.98]',
      tone === 'coral' ? 'border-cmd-coral bg-cmd-coral text-cmd-black hover:brightness-110'
        : tone === 'blue' ? 'border-cmd-blue/70 bg-cmd-blue/80 text-cmd-black hover:bg-cmd-blue'
          : 'border-cmd-line bg-cmd-char text-cmd-ivory hover:border-cmd-grey')}>
      <I size={22} className="shrink-0" />
      <span className="leading-tight">{label}</span>
    </Link>
  )
}

function MiniStats({ rows }: { rows: [string, string | number][] }) {
  return (
    <dl className="mt-2 space-y-0.5 border-t border-cmd-line pt-2 text-[11px]">
      {rows.map(([l, v]) => <div key={l} className="flex justify-between gap-2"><dt className="text-cmd-grey">{l}</dt><dd className="truncate font-medium text-cmd-ivory">{v}</dd></div>)}
    </dl>
  )
}
