// CUSTOMERS: everyone who has ordered, worked out from the orders table (the shop keeps contact details on each order).
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Copy, Mail, MessageCircle, MessageSquare, Phone, Plus, Search, Trash2 } from 'lucide-react'
import { cx, money } from '../../../lib/format'
import { toast } from '../../../components/Toast'
import { useCommand, useCustomers, ago, place, waLink, type Customer } from './data'
import { Area, Btn, BtnLink, EmptyState, Field, In, ListSkeleton, PageHero, Panel, PayPill, Pill, Sel, StatusPill, Tabs, NotConnected } from './ui'
import { ItemThumb } from './ItemThumb'

const TIER: Record<Customer['status'], [string, string]> = { new: ['blue', 'New'], returning: ['cyan', 'Returning'], vip: ['coral', 'VIP · 3+ orders'] }

export default function Customers() {
  const { orders } = useCommand()
  const all = useCustomers(orders)
  const [q, setQ] = useState('')
  const [f, setF] = useState<'all' | Customer['status']>('all')
  const [sort, setSort] = useState<'recent' | 'spent' | 'orders' | 'az'>('recent')
  const nav = useNavigate()

  const list = useMemo(() => {
    if (!all) return null
    const s = q.trim().toLowerCase()
    const out = all.filter((c) => (f === 'all' || c.status === f) && (!s || [c.name, c.email, c.phone, c.address].some((v) => v.toLowerCase().includes(s))))
    const by = { recent: (a: Customer, b: Customer) => b.last.localeCompare(a.last), spent: (a: Customer, b: Customer) => b.spent - a.spent, orders: (a: Customer, b: Customer) => b.count - a.count, az: (a: Customer, b: Customer) => a.name.localeCompare(b.name) }
    return out.sort(by[sort])
  }, [all, q, f, sort])
  const n = (k: Customer['status']) => all?.filter((c) => c.status === k).length ?? 0

  return (
    <div>
      <PageHero title="Customers" sub="Your crew · your people" image="/products/frtb-vest-white-front.jpg" imagePos="85% 40%">
        <BtnLink to="/admin/customers/message" size="lg"><MessageSquare size={16} /> Message customers</BtnLink>
      </PageHero>
      <div className="mb-3">
        <Tabs value={f} onChange={setF} items={[{ id: 'all', label: 'All', count: all?.length }, { id: 'new', label: 'New', count: n('new') }, { id: 'returning', label: 'Returning', count: n('returning') }, { id: 'vip', label: 'VIP', count: n('vip') }]} />
      </div>
      <div className="mb-4 flex gap-2">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-cmd-grey" />
          <In value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone, area…" className="!pl-10" />
        </label>
        <Sel value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="!w-auto" aria-label="Sort">
          <option value="recent">Last purchase</option><option value="spent">Most spent</option><option value="orders">Most orders</option><option value="az">A to Z</option>
        </Sel>
      </div>
      {!list ? <ListSkeleton /> : list.length === 0 ? <EmptyState title={all?.length ? 'No customers match' : 'No customers yet'}>Customers appear after their first order.</EmptyState> : (
        <div className="space-y-2">
          {list.map((c) => (
            <button key={c.key} onClick={() => nav(`/admin/customers/${encodeURIComponent(c.key)}`)} className="cmd-panel flex w-full items-center gap-3 p-3 text-left transition hover:border-cmd-grey">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-cmd-line bg-cmd-graphite font-display text-sm font-bold text-cmd-ivory">{c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.name}</p>
                <p className="truncate text-xs text-cmd-grey">{c.email || c.phone}{place(c.address) && ` · ${place(c.address)}`}</p>
                <p className="mt-0.5 text-xs text-cmd-ivory/70">{c.count} order{c.count === 1 ? '' : 's'} · last {ago(c.last)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Pill tone={TIER[c.status][0]}>{TIER[c.status][1]}</Pill>
                <p className="text-sm font-semibold">{money(c.spent)}</p>
              </div>
              <ChevronRight size={18} className="text-cmd-grey" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Customer profile
// ---------------------------------------------------------------------------
export function CustomerProfile() {
  const { key = '' } = useParams()
  const { orders } = useCommand()
  const all = useCustomers(orders)
  const c = all?.find((x) => x.key === decodeURIComponent(key).toLowerCase())
  if (!all) return <ListSkeleton rows={4} />
  if (!c) return <EmptyState title="Customer not found" action={<Link to="/admin/customers" className="text-cmd-blue">Back to customers</Link>} />
  const aov = c.count ? c.spent / c.count : 0
  const items = c.orders.flatMap((o) => o.items)
  const fav = [...items.reduce((m, i) => m.set(i.name, (m.get(i.name) ?? 0) + i.qty), new Map<string, number>())].sort((a, b) => b[1] - a[1])[0]
  const sizes = [...new Set(items.map((i) => i.size))]
  return (
    <div className="space-y-4">
      <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-sm text-cmd-grey hover:text-cmd-ivory"><ArrowLeft size={16} /> Customers</Link>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-full border border-cmd-coral/50 bg-cmd-coral/10 font-display text-xl font-bold text-cmd-coral">{c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
        <div>
          <h1 className="font-poster text-2xl uppercase sm:text-3xl">{c.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-cmd-grey"><Pill tone={TIER[c.status][0]}>{TIER[c.status][1]}</Pill> Customer since {new Date(c.first).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[['Lifetime spend', money(c.spent)], ['Orders', String(c.count)], ['Average order', money(aov)], ['Last purchase', ago(c.last)]].map(([l, v]) => (
          <Panel key={l} className="p-3"><p className="text-[10px] uppercase tracking-[.16em] text-cmd-grey">{l}</p><p className="mt-1 font-display text-lg font-bold">{v}</p></Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Panel className="p-4">
          <h2 className="cmd-label !text-cmd-ivory">Purchase history</h2>
          <div className="space-y-2">
            {c.orders.map((o) => (
              <Link key={o.id} to={`/admin/orders/${o.id}`} className="flex items-center gap-3 rounded-[10px] border border-cmd-line bg-black/20 p-2.5 hover:border-cmd-grey">
                <ItemThumb item={o.items[0]} className="h-12 w-12" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold">#{o.code}</p>
                  <p className="truncate text-xs text-cmd-grey">{new Date(o.created_at).toLocaleDateString()} · {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
                  <div className="mt-1 flex gap-1"><PayPill s={o.payment_status} /><StatusPill s={o.status} /></div>
                </div>
                <p className="text-sm font-semibold">{money(o.total)}</p>
              </Link>
            ))}
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel className="space-y-2 p-4 text-sm">
            <h2 className="cmd-label !text-cmd-ivory">Contact</h2>
            {c.email && <p className="flex items-center gap-2"><Mail size={15} className="text-cmd-grey" /> {c.email}</p>}
            {c.phone && <p className="flex items-center gap-2"><Phone size={15} className="text-cmd-grey" /> {c.phone}</p>}
            {c.address && <p className="whitespace-pre-line text-cmd-ivory/80">{c.address}</p>}
            <div className="grid grid-cols-2 gap-2 pt-2">
              {c.phone && <a href={waLink(c.phone, `Hi ${c.name.split(' ')[0]}! `)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-cmd-line py-2 text-xs font-semibold hover:border-cmd-grey"><MessageCircle size={14} /> WhatsApp</a>}
              {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-cmd-line py-2 text-xs font-semibold hover:border-cmd-grey"><Mail size={14} /> Email</a>}
            </div>
            <BtnLink to={`/admin/customers/message?to=${encodeURIComponent(c.key)}`} className="mt-1 w-full"><MessageSquare size={15} /> Compose message</BtnLink>
          </Panel>
          <Panel className="space-y-1.5 p-4 text-sm">
            <h2 className="cmd-label !text-cmd-ivory">Notes</h2>
            {fav && <p>Favourite: <b>{fav[0]}</b> ({fav[1]} bought)</p>}
            <p>Sizes: {sizes.join(', ') || '—'}</p>
            {c.orders.filter((o) => o.notes).slice(0, 3).map((o) => <p key={o.id} className="text-cmd-ivory/70">“{o.notes}” <span className="text-xs text-cmd-grey">on {o.code}</span></p>)}
            <p className="pt-1 text-xs text-cmd-grey">Customer tags and private notes aren&rsquo;t stored in the shop yet; notes here come from their orders.</p>
          </Panel>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Messaging: compose once, send through your own WhatsApp or email. Nothing is sent from here,
// so nothing is ever marked "sent" that wasn't.
// ---------------------------------------------------------------------------
interface Tpl { id: string; name: string; body: string }
const TPL_KEY = 'cmd.templates'
const DEFAULT_TPLS: Tpl[] = [
  { id: 'ready', name: 'Order ready', body: 'Hi {first}! Your Smug Para order is ready. Reply here to arrange pickup or delivery. Faith Rewards The Brave.' },
  { id: 'drop', name: 'New drop', body: 'Hi {first}! A new cargo just landed at smugpara.com. It leaves the dock Wednesday 11:59pm, so grab yours before it sails.' },
  { id: 'thanks', name: 'Thank you', body: 'Hi {first}, thank you for riding with Smuggler\'s Paradise. Tag us when you wear it!' },
]
const loadTpls = (): Tpl[] => { try { return JSON.parse(localStorage.getItem(TPL_KEY) ?? '') } catch { return DEFAULT_TPLS } }

export function Messages() {
  const { orders } = useCommand()
  const all = useCustomers(orders)
  const [params] = useSearchParams()
  const [picked, setPicked] = useState<Set<string>>(() => new Set(params.get('to') ? [params.get('to')!] : []))
  const [q, setQ] = useState('')
  const [tpls, setTpls] = useState<Tpl[]>(loadTpls)
  const [body, setBody] = useState('')
  const [tplName, setTplName] = useState('')
  const [review, setReview] = useState(false)

  const shown = (all ?? []).filter((c) => !q || [c.name, c.email, c.phone].some((v) => v.toLowerCase().includes(q.toLowerCase())))
  const chosen = (all ?? []).filter((c) => picked.has(c.key))
  const fill = (c: Customer) => body.replace(/\{first\}/g, c.name.split(' ')[0]).replace(/\{name\}/g, c.name)
  const toggle = (k: string) => { const s = new Set(picked); s.has(k) ? s.delete(k) : s.add(k); setPicked(s) }
  const saveTpls = (t: Tpl[]) => { setTpls(t); localStorage.setItem(TPL_KEY, JSON.stringify(t)) }

  return (
    <div className="space-y-4">
      <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-sm text-cmd-grey hover:text-cmd-ivory"><ArrowLeft size={16} /> Customers</Link>
      <h1 className="font-poster text-3xl uppercase">Message customers</h1>
      <NotConnected title="How sending works">
        smugpara.com has no email or SMS service connected, so messages go out through <b>your own WhatsApp or email</b>: each customer gets a ready-written message you send yourself. Nothing is sent automatically. Only message people about their orders, or customers who said they&rsquo;re happy to hear about drops.
      </NotConnected>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Panel className="p-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="cmd-label !mb-0 !text-cmd-ivory">Recipients ({picked.size})</h2>{picked.size > 0 && <button onClick={() => setPicked(new Set())} className="text-xs text-cmd-grey hover:text-cmd-ivory">Clear</button>}</div>
          <In value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers…" className="mb-2" />
          <div className="cmd-scroll max-h-[340px] space-y-1 overflow-y-auto">
            {shown.map((c) => (
              <label key={c.key} className={cx('flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-white/5', picked.has(c.key) && 'bg-cmd-coral/10')}>
                <input type="checkbox" checked={picked.has(c.key)} onChange={() => toggle(c.key)} className="accent-[#FF5E5B]" />
                <span className="min-w-0 flex-1"><span className="block truncate">{c.name}</span><span className="block truncate text-xs text-cmd-grey">{c.phone || 'no phone'} · {c.email || 'no email'}</span></span>
              </label>
            ))}
            {!shown.length && <p className="p-3 text-xs text-cmd-grey">No customers.</p>}
          </div>
        </Panel>

        <Panel className="space-y-3 p-4">
          <h2 className="cmd-label !text-cmd-ivory">Message</h2>
          <div className="flex flex-wrap gap-1.5">
            {tpls.map((t) => (
              <span key={t.id} className="inline-flex items-center rounded-full border border-cmd-line text-xs">
                <button onClick={() => setBody(t.body)} className="py-1 pl-3 pr-2 hover:text-cmd-coral">{t.name}</button>
                <button onClick={() => saveTpls(tpls.filter((x) => x.id !== t.id))} aria-label={`Delete template ${t.name}`} className="py-1 pr-2 text-cmd-grey hover:text-cmd-coral"><Trash2 size={12} /></button>
              </span>
            ))}
          </div>
          <Field label="Text" hint="{first} becomes each customer's first name"><Area value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[140px]" placeholder="Hi {first}! …" /></Field>
          <div className="flex gap-2">
            <In value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Template name" />
            <Btn tone="outline" disabled={!tplName.trim() || !body.trim()} onClick={() => { saveTpls([...tpls, { id: crypto.randomUUID?.() ?? String(Date.now()), name: tplName.trim(), body }]); setTplName(''); toast.success('Template saved on this device') }}><Plus size={15} /> Save template</Btn>
          </div>
          <div className="flex justify-end"><Btn disabled={!body.trim() || !picked.size} onClick={() => setReview(true)}>Review {picked.size || ''} message{picked.size === 1 ? '' : 's'}</Btn></div>
        </Panel>
      </div>

      {review && (
        <Panel className="space-y-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="cmd-label !mb-0 !text-cmd-ivory">Review & send ({chosen.length})</h2>
            {chosen.some((c) => c.email) && <Btn size="sm" tone="outline" onClick={() => { navigator.clipboard?.writeText(chosen.filter((c) => c.email).map((c) => c.email).join(', ')); toast.success('Emails copied: paste them in BCC') }}><Copy size={13} /> Copy emails for BCC</Btn>}
          </div>
          {chosen.map((c) => (
            <div key={c.key} className="rounded-[10px] border border-cmd-line bg-black/25 p-3">
              <p className="text-sm font-semibold">{c.name}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-cmd-ivory/80">{fill(c)}</p>
              <div className="mt-2 flex gap-2">
                {c.phone && <a href={waLink(c.phone, fill(c))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-[10px] bg-emerald-500/90 px-3 py-1.5 text-xs font-semibold text-black"><MessageCircle size={13} /> Open in WhatsApp</a>}
                {c.email && <a href={`mailto:${c.email}?subject=${encodeURIComponent("Smuggler's Paradise")}&body=${encodeURIComponent(fill(c))}`} className="inline-flex items-center gap-1.5 rounded-[10px] border border-cmd-line px-3 py-1.5 text-xs font-semibold"><Mail size={13} /> Open in email</a>}
              </div>
            </div>
          ))}
          <p className="text-xs text-cmd-grey">Each button opens the message in your app. It&rsquo;s sent when you press send there.</p>
        </Panel>
      )}
    </div>
  )
}
