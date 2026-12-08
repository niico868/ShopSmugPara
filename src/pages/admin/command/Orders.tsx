// ORDERS: the order-processing headquarters.
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Download, Search, SlidersHorizontal, X } from 'lucide-react'
import { cx, money } from '../../../lib/format'
import type { Order } from '../../../lib/types'
import { useCommand, ago, place } from './data'
import { Btn, EmptyState, Field, In, ListSkeleton, PageHero, PayPill, Sheet, StatusPill, Tabs } from './ui'
import { ItemThumb } from './ItemThumb'

type F = 'all' | 'new' | 'unpaid' | 'paid' | 'processing' | 'ready' | 'fulfilled' | 'cancelled' | 'refunded'
const MATCH: Record<F, (o: Order) => boolean> = {
  all: () => true,
  new: (o) => o.status === 'pending',
  unpaid: (o) => o.payment_status === 'unpaid' && o.status !== 'cancelled',
  paid: (o) => o.payment_status === 'paid',
  processing: (o) => ['confirmed', 'in_production'].includes(o.status),
  ready: (o) => ['ready', 'shipped'].includes(o.status),
  fulfilled: (o) => o.status === 'delivered',
  cancelled: (o) => o.status === 'cancelled',
  refunded: (o) => o.payment_status === 'refunded',
}
const LABEL: Record<F, string> = { all: 'All', new: 'New', unpaid: 'Payment pending', paid: 'Paid', processing: 'Processing', ready: 'Ready / shipped', fulfilled: 'Fulfilled', cancelled: 'Cancelled', refunded: 'Refunded' }

const qty = (o: Order) => o.items.reduce((s, i) => s + i.qty, 0)

function csv(rows: Order[]) {
  const head = ['code', 'date', 'customer', 'email', 'phone', 'items', 'total', 'payment', 'status', 'fulfillment', 'address']
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const body = rows.map((o) => [o.code, o.created_at, o.customer_name, o.email, o.phone, o.items.map((i) => `${i.qty}x ${i.name} (${i.size})`).join('; '), o.total, o.payment_status, o.status, o.fulfillment, o.address].map(esc).join(','))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([[head.join(','), ...body].join('\n')], { type: 'text/csv' }))
  a.download = `smugpara-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
}

export default function Orders() {
  const { orders } = useCommand()
  const [params, setParams] = useSearchParams()
  const f = (params.get('f') as F) || 'all'
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ from: '', to: '', min: '', max: '' })
  const [open, setOpen] = useState(false)
  const active = Object.values(filters).some(Boolean)

  const list = useMemo(() => {
    if (!orders) return null
    const s = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (!MATCH[f](o)) return false
      if (filters.from && o.created_at < filters.from) return false
      if (filters.to && o.created_at.slice(0, 10) > filters.to) return false
      if (filters.min && o.total < Number(filters.min)) return false
      if (filters.max && o.total > Number(filters.max)) return false
      if (!s) return true
      return [o.code, o.customer_name, o.email, o.phone, o.address, ...o.items.map((i) => i.name)].some((v) => v?.toLowerCase().includes(s))
    })
  }, [orders, f, q, filters])

  const n = (k: F) => orders?.filter(MATCH[k]).length ?? 0
  const cards: F[] = ['all', 'new', 'paid', 'processing', 'fulfilled', 'cancelled']

  return (
    <div>
      <PageHero title="Orders" sub="Process · fulfil · deliver" image="/products/frtb-tee-red-front.jpg" imagePos="80% 40%" />

      <div className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {cards.map((k) => (
          <button key={k} onClick={() => setParams(k === 'all' ? {} : { f: k })} className={cx('cmd-panel p-3 text-left transition hover:border-cmd-grey', f === k && '!border-cmd-coral')}>
            <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-cmd-grey">{k === 'all' ? 'All orders' : LABEL[k]}</p>
            <p className={cx('mt-1 font-display text-2xl font-bold', k === 'new' && n(k) ? 'text-amber-300' : 'text-cmd-ivory')}>{orders ? n(k) : '·'}</p>
          </button>
        ))}
      </div>

      <div className="mb-3 flex gap-2">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-cmd-grey" />
          <In value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code, customer, phone, item…" className="!pl-10" />
        </label>
        <Btn tone="outline" onClick={() => setOpen(true)} className={cx(active && '!border-cmd-coral')}><SlidersHorizontal size={16} /><span className="max-sm:sr-only">Filter</span></Btn>
        <Btn tone="outline" onClick={() => list && csv(list)} title="Download CSV"><Download size={16} /><span className="max-sm:sr-only">CSV</span></Btn>
      </div>
      <div className="mb-4">
        <Tabs value={f} onChange={(v) => setParams(v === 'all' ? {} : { f: v })} items={(Object.keys(LABEL) as F[]).map((k) => ({ id: k, label: LABEL[k], count: orders ? n(k) : undefined }))} />
      </div>
      {active && (
        <button onClick={() => setFilters({ from: '', to: '', min: '', max: '' })} className="mb-3 inline-flex items-center gap-1 rounded-full border border-cmd-line px-3 py-1 text-xs text-cmd-ivory/80 hover:border-cmd-grey">
          Date / amount filter on <X size={13} />
        </button>
      )}

      {!list ? <ListSkeleton /> : list.length === 0 ? (
        <EmptyState title={orders?.length ? 'No orders match' : 'No orders yet'}>{orders?.length ? 'Try another filter or search.' : 'Orders from smugpara.com appear here live.'}</EmptyState>
      ) : (
        <>
          {/* Phone: cards */}
          <div className="space-y-2 md:hidden">
            {list.map((o) => (
              <Link key={o.id} to={`/admin/orders/${o.id}`} className="cmd-panel flex gap-3 p-3">
                <ItemThumb item={o.items[0]} className="h-16 w-16" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-sm font-semibold">#{o.code}</p>
                    <p className="text-sm font-semibold">{money(o.total)}</p>
                  </div>
                  <p className="truncate text-xs text-cmd-grey">{o.customer_name} · {ago(o.created_at)}</p>
                  <p className="truncate text-xs text-cmd-ivory/70">{qty(o)} item{qty(o) === 1 ? '' : 's'} · {o.items.map((i) => i.name).join(', ')}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1"><PayPill s={o.payment_status} /><StatusPill s={o.status} /></div>
                </div>
              </Link>
            ))}
          </div>
          {/* Tablet / desktop: table */}
          <div className="cmd-panel hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-cmd-line text-left text-[10px] uppercase tracking-[.16em] text-cmd-grey">
                <tr><th className="p-3 pl-4">Order</th><th className="p-3">Customer</th><th className="p-3">Date</th><th className="p-3">Items</th><th className="p-3 text-right">Total</th><th className="p-3">Payment</th><th className="p-3">Fulfilment</th><th /></tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id} className="group border-b border-cmd-line/60 last:border-0 hover:bg-white/[.03]">
                    <td className="p-3 pl-4"><Link to={`/admin/orders/${o.id}`} className="flex items-center gap-3"><ItemThumb item={o.items[0]} className="h-10 w-10" /><span className="font-mono font-semibold">#{o.code}</span></Link></td>
                    <td className="p-3"><p className="font-medium">{o.customer_name}</p><p className="text-xs text-cmd-grey">{o.fulfillment === 'pickup' ? 'Pickup' : place(o.address) || 'Delivery'}</p></td>
                    <td className="whitespace-nowrap p-3 text-cmd-ivory/80">{new Date(o.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}<p className="text-xs text-cmd-grey">{new Date(o.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</p></td>
                    <td className="max-w-[220px] truncate p-3 text-cmd-ivory/80">{qty(o)} · {o.items.map((i) => i.name).join(', ')}</td>
                    <td className="p-3 text-right font-semibold">{money(o.total)}</td>
                    <td className="p-3"><PayPill s={o.payment_status} /></td>
                    <td className="p-3"><StatusPill s={o.status} /></td>
                    <td className="p-3 pr-4"><Link to={`/admin/orders/${o.id}`} aria-label={`Open ${o.code}`}><ChevronRight size={18} className="text-cmd-grey group-hover:text-cmd-ivory" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-cmd-grey">{list.length} of {orders?.length} orders</p>
        </>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Filter orders">
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><In type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></Field>
          <Field label="To"><In type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></Field>
          <Field label="Min total"><In type="number" min={0} inputMode="decimal" value={filters.min} onChange={(e) => setFilters({ ...filters, min: e.target.value })} /></Field>
          <Field label="Max total"><In type="number" min={0} inputMode="decimal" value={filters.max} onChange={(e) => setFilters({ ...filters, max: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-between">
          <Btn tone="ghost" onClick={() => setFilters({ from: '', to: '', min: '', max: '' })}>Clear</Btn>
          <Btn onClick={() => setOpen(false)}>Show orders</Btn>
        </div>
      </Sheet>
    </div>
  )
}
