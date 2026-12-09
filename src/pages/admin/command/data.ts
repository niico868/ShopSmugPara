// SMUGPARA COMMAND data layer.
// Source of truth is the shop's own database (Supabase, project in CLAUDE.md), read through src/lib/api.ts,
// so the Command app and smugpara.com always show the same orders and products. Nothing here is made up:
// every figure is worked out from real order rows, and anything the shop doesn't record is shown as "not connected".
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { listOrders, listProducts, subscribeOrders } from '../../../lib/api'
import { DEMO, SUPABASE_ERROR } from '../../../lib/supabase'
import type { Order, Product } from '../../../lib/types'

// ---------------------------------------------------------------------------
// Shared store: one fetch per screen load, refreshed live when orders change.
// ---------------------------------------------------------------------------
type Conn = 'demo' | 'live' | 'error' | 'connecting'
interface State {
  orders: Order[] | null
  products: Product[] | null
  lastSync: Date | null
  conn: Conn
  error: string | null
}
let state: State = { orders: null, products: null, lastSync: null, conn: DEMO ? 'demo' : SUPABASE_ERROR ? 'error' : 'connecting', error: SUPABASE_ERROR }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

let started = false
let inflight: Promise<void> | null = null

export function refresh(): Promise<void> {
  if (inflight) return inflight
  inflight = Promise.all([listOrders(), listProducts(true)])
    .then(([orders, products]) => set({ orders, products, lastSync: new Date(), conn: DEMO ? 'demo' : 'live', error: null }))
    .catch((e: Error) => set({ orders: state.orders ?? [], products: state.products ?? [], conn: 'error', error: e.message }))
    .finally(() => { inflight = null })
  return inflight
}
export const refreshProducts = () => listProducts(true).then((products) => set({ products, lastSync: new Date() }))

function start() {
  if (started) return
  started = true
  refresh()
  subscribeOrders(() => { listOrders().then((orders) => set({ orders, lastSync: new Date() })).catch(() => {}) })
}

export function useCommand() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, () => state)
}

// ---------------------------------------------------------------------------
// Reporting periods
// ---------------------------------------------------------------------------
export type PeriodId = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'custom'
export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: 'today', label: 'Today' }, { id: 'yesterday', label: 'Yesterday' }, { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' }, { id: '90d', label: '90 days' }, { id: 'custom', label: 'Custom' },
]
const DAY = 86_400_000
const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }

export interface Range { from: Date; to: Date; days: number }
export function periodRange(id: PeriodId, custom?: { from: string; to: string }): Range {
  const today = startOfDay(new Date())
  const end = new Date(today.getTime() + DAY)
  switch (id) {
    case 'today': return { from: today, to: end, days: 1 }
    case 'yesterday': return { from: new Date(today.getTime() - DAY), to: today, days: 1 }
    case '7d': return { from: new Date(end.getTime() - 7 * DAY), to: end, days: 7 }
    case '90d': return { from: new Date(end.getTime() - 90 * DAY), to: end, days: 90 }
    case 'custom': {
      const f = custom?.from ? startOfDay(new Date(custom.from + 'T00:00')) : new Date(end.getTime() - 30 * DAY)
      const t = custom?.to ? new Date(startOfDay(new Date(custom.to + 'T00:00')).getTime() + DAY) : end
      return { from: f, to: t, days: Math.max(1, Math.round((t.getTime() - f.getTime()) / DAY)) }
    }
    default: return { from: new Date(end.getTime() - 30 * DAY), to: end, days: 30 }
  }
}
export const previous = (r: Range): Range => ({ from: new Date(r.from.getTime() - r.days * DAY), to: r.from, days: r.days })
export const inRange = (iso: string, r: Range) => { const t = new Date(iso).getTime(); return t >= r.from.getTime() && t < r.to.getTime() }

/** Orders that count as sales: not cancelled and not refunded. */
export const counts = (o: Order) => o.status !== 'cancelled' && o.payment_status !== 'refunded'
export const pctChange = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null)

/** Daily totals for a range, for sparklines and charts. */
export function daily(orders: Order[], r: Range, pick: (o: Order) => number = (o) => o.total) {
  const n = Math.min(r.days, 120)
  const out = Array.from({ length: n }, (_, i) => ({ date: new Date(r.from.getTime() + i * DAY), value: 0, orders: 0 }))
  for (const o of orders) {
    if (!counts(o) || !inRange(o.created_at, r)) continue
    const i = Math.floor((new Date(o.created_at).getTime() - r.from.getTime()) / DAY)
    if (out[i]) { out[i].value += pick(o); out[i].orders += 1 }
  }
  return out
}

/** Hourly buckets when the range is one day, so "Today" still draws a line. */
export function series(orders: Order[], r: Range) {
  if (r.days > 1) return daily(orders, r).map((d) => d.value)
  const out = Array(24).fill(0)
  for (const o of orders) if (counts(o) && inRange(o.created_at, r)) out[new Date(o.created_at).getHours()] += o.total
  return out
}

// ---------------------------------------------------------------------------
// Customers (worked out from orders: the shop has no separate customer table)
// ---------------------------------------------------------------------------
export interface Customer {
  key: string
  name: string
  email: string
  phone: string
  address: string
  orders: Order[]
  count: number
  spent: number
  first: string
  last: string
  status: 'new' | 'returning' | 'vip'
}
export const customerKey = (o: Pick<Order, 'email' | 'phone'>) => (o.email || o.phone || '').trim().toLowerCase()

export function buildCustomers(orders: Order[]): Customer[] {
  const map = new Map<string, Customer>()
  for (const o of [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const key = customerKey(o)
    if (!key) continue
    let c = map.get(key)
    if (!c) {
      c = { key, name: o.customer_name, email: o.email, phone: o.phone, address: o.address, orders: [], count: 0, spent: 0, first: o.created_at, last: o.created_at, status: 'new' }
      map.set(key, c)
    }
    c.orders.unshift(o)
    c.name = o.customer_name || c.name
    c.phone = o.phone || c.phone
    c.address = o.address || c.address
    c.last = o.created_at
    if (counts(o)) { c.count += 1; c.spent += o.total }
  }
  return [...map.values()].map((c) => ({ ...c, status: c.count >= 3 ? 'vip' : c.count >= 2 ? 'returning' : 'new' }))
}

export const useCustomers = (orders: Order[] | null) => useMemo(() => (orders ? buildCustomers(orders) : null), [orders])

/** Town or area from a free-text address (last comma part), for the "location" column. */
export const place = (address: string) => {
  const parts = address.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)
  return parts.length ? parts[parts.length - 1] : ''
}

// ---------------------------------------------------------------------------
// Product performance (from order lines)
// ---------------------------------------------------------------------------
export interface Perf { units: number; revenue: number }
export function productPerf(orders: Order[] | null): Map<string, Perf> {
  const m = new Map<string, Perf>()
  for (const o of orders ?? []) {
    if (!counts(o)) continue
    for (const i of o.items) {
      if (!i.product_id) continue
      const p = m.get(i.product_id) ?? { units: 0, revenue: 0 }
      p.units += i.qty; p.revenue += i.qty * i.unit_price
      m.set(i.product_id, p)
    }
  }
  return m
}

export const saleEnded = (p: Product) => !!p.sale_ends_at && new Date(p.sale_ends_at).getTime() < Date.now()

// ---------------------------------------------------------------------------
// Notifications (worked out from live data; "seen" is remembered on this device)
// ---------------------------------------------------------------------------
export interface Note { id: string; at: string; kind: 'order' | 'payment' | 'fulfil' | 'proof' | 'drop' | 'sync'; title: string; body: string; to: string }
const SEEN = 'cmd.notes.seen'
export const seenAt = () => Number(localStorage.getItem(SEEN) || 0)
export const markSeen = () => { localStorage.setItem(SEEN, String(Date.now())); window.dispatchEvent(new Event('cmd:seen')) }

export function buildNotes(orders: Order[] | null, products: Product[] | null, conn: Conn, error: string | null): Note[] {
  const out: Note[] = []
  if (conn === 'error') out.push({ id: 'sync', at: new Date().toISOString(), kind: 'sync', title: 'Sync failed', body: error ?? 'The database could not be reached.', to: '/admin/connection' })
  for (const o of orders ?? []) {
    if (o.status === 'pending' && o.payment_status === 'unpaid')
      out.push({ id: 'new' + o.id, at: o.created_at, kind: 'order', title: `New order ${o.code}`, body: `${o.customer_name} · awaiting payment`, to: `/admin/orders/${o.id}` })
    if (o.payment_status === 'paid' && ['pending', 'confirmed'].includes(o.status))
      out.push({ id: 'paid' + o.id, at: o.created_at, kind: 'payment', title: `${o.code} is paid`, body: 'Ready to go into production', to: `/admin/orders/${o.id}` })
    if (o.status === 'ready')
      out.push({ id: 'ready' + o.id, at: o.created_at, kind: 'fulfil', title: `${o.code} needs fulfilling`, body: o.fulfillment === 'pickup' ? 'Packed: waiting for pickup' : 'Packed: ship or deliver it', to: `/admin/orders/${o.id}` })
    if (o.proof_status === 'changes')
      out.push({ id: 'proof' + o.id, at: o.created_at, kind: 'proof', title: `Proof changes on ${o.code}`, body: o.proof_note || 'Customer asked for changes', to: `/admin/orders/${o.id}` })
  }
  for (const p of products ?? []) {
    if (!p.sale_ends_at || !p.active) continue
    const left = new Date(p.sale_ends_at).getTime() - Date.now()
    if (left > 0 && left < 2 * DAY)
      out.push({ id: 'drop' + p.id, at: new Date().toISOString(), kind: 'drop', title: `${p.name} closes soon`, body: `Sale ends ${new Date(p.sale_ends_at).toLocaleString()}`, to: `/admin/products/${p.id}` })
  }
  return out.sort((a, b) => b.at.localeCompare(a.at))
}

export function useNotes() {
  const s = useCommand()
  const [seen, setSeen] = useState(seenAt)
  useEffect(() => { const f = () => setSeen(seenAt()); window.addEventListener('cmd:seen', f); return () => window.removeEventListener('cmd:seen', f) }, [])
  const notes = useMemo(() => buildNotes(s.orders, s.products, s.conn, s.error), [s.orders, s.products, s.conn, s.error])
  return { notes, unread: notes.filter((n) => new Date(n.at).getTime() > seen).length }
}

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** WhatsApp link for a phone number (Trinidad numbers without a country code get 1-868). */
export function waLink(phone: string, text: string) {
  let d = phone.replace(/\D/g, '')
  if (d.length === 7) d = '1868' + d
  if (d.length === 10 && d.startsWith('868')) d = '1' + d
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : ''
}
