// ANALYTICS & REPORTING: every figure is worked out from the shop's own order records.
import { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { cx, money } from '../../../lib/format'
import { useCommand, useCustomers, PERIODS, periodRange, previous, inRange, counts, pctChange, daily, type PeriodId } from './data'
import { C, Delta, In, NotConnected, PageHero, Panel, SectionTitle, Skel } from './ui'

const tip = { contentStyle: { background: '#171717', border: '1px solid #2c2c2c', borderRadius: 10, fontSize: 12, color: '#E8DFD0' }, labelStyle: { color: '#929292' }, cursor: { fill: 'rgba(255,255,255,.04)' } }

export default function Analytics() {
  const { orders, products, conn } = useCommand()
  const customers = useCustomers(orders)
  const [pid, setPid] = useState<PeriodId>('30d')
  const [custom, setCustom] = useState({ from: '', to: '' })

  const a = useMemo(() => {
    if (!orders || !customers) return null
    const r = periodRange(pid, custom), pr = previous(r)
    const cur = orders.filter((o) => counts(o) && inRange(o.created_at, r))
    const prev = orders.filter((o) => counts(o) && inRange(o.created_at, pr))
    const refunded = orders.filter((o) => o.payment_status === 'refunded' && inRange(o.created_at, r)).reduce((s, o) => s + o.total, 0)
    const gross = cur.reduce((s, o) => s + o.subtotal, 0)
    const discounts = cur.reduce((s, o) => s + Number(o.discount ?? 0), 0)
    const shipping = cur.reduce((s, o) => s + o.shipping, 0)
    const total = cur.reduce((s, o) => s + o.total, 0)
    const paid = cur.filter((o) => o.payment_status === 'paid').reduce((s, o) => s + o.total, 0)
    const prevTotal = prev.reduce((s, o) => s + o.total, 0)
    const cat = new Map((products ?? []).map((p) => [p.id, p.category]))
    const byProduct = new Map<string, { units: number; revenue: number }>()
    const byCat = new Map<string, number>()
    for (const o of cur) for (const i of o.items) {
      const name = i.kind === 'custom' ? 'Custom designs' : i.name
      const p = byProduct.get(name) ?? { units: 0, revenue: 0 }
      p.units += i.qty; p.revenue += i.qty * i.unit_price; byProduct.set(name, p)
      const c = i.kind === 'custom' ? 'Custom designs' : cat.get(i.product_id ?? '') ?? 'Other'
      byCat.set(c, (byCat.get(c) ?? 0) + i.qty * i.unit_price)
    }
    const newC = customers.filter((c) => inRange(c.first, r))
    const buyers = new Set(cur.map((o) => (o.email || o.phone).toLowerCase()))
    const returningBuyers = [...buyers].filter((k) => !newC.some((c) => c.key === k)).length
    const days = daily(orders, r).map((d) => ({ label: d.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), revenue: Math.round(d.value), orders: d.orders }))
    return {
      r, total, gross, discounts, shipping, refunded, net: total - shipping, paid, count: cur.length, aov: cur.length ? total / cur.length : 0,
      totalPct: pctChange(total, prevTotal), countPct: pctChange(cur.length, prev.length),
      units: cur.reduce((s, o) => s + o.items.reduce((x, i) => x + i.qty, 0), 0),
      top: [...byProduct.entries()].sort((x, y) => y[1].revenue - x[1].revenue).slice(0, 8),
      cats: [...byCat.entries()].sort((x, y) => y[1] - x[1]).map(([name, revenue]) => ({ name, revenue: Math.round(revenue) })),
      newCustomers: newC.length, returningBuyers, buyers: buyers.size, days,
    }
  }, [orders, customers, products, pid, custom])

  return (
    <div className="space-y-5">
      <PageHero title="Analytics" sub="Revenue · products · people" image="/products/dead-run-black-front.jpg" imagePos="85% 40%" />

      <div className="flex flex-wrap items-center gap-2">
        <div className="cmd-scroll flex overflow-x-auto rounded-[10px] border border-cmd-line bg-cmd-char p-0.5">
          {PERIODS.map((p) => <button key={p.id} onClick={() => setPid(p.id)} className={cx('shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold', pid === p.id ? 'bg-cmd-coral text-cmd-black' : 'text-cmd-grey hover:text-cmd-ivory')}>{p.label}</button>)}
        </div>
        {pid === 'custom' && <div className="flex gap-2"><In type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="!w-auto !py-1.5" aria-label="From" /><In type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="!w-auto !py-1.5" aria-label="To" /></div>}
      </div>
      <p className="-mt-2 text-xs text-cmd-grey">Source: {conn === 'demo' ? 'sample orders in this browser (demo mode)' : 'smugpara.com order records'}. Cancelled and refunded orders are left out of sales. Compared with the previous {a?.r.days ?? ''} day{a?.r.days === 1 ? '' : 's'}.</p>

      {!a ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skel key={i} className="h-24" />)}</div> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Total sales" value={money(a.total)} extra={<Delta pct={a.totalPct} />} />
            <Kpi label="Orders" value={String(a.count)} extra={<Delta pct={a.countPct} />} />
            <Kpi label="Average order" value={money(a.aov)} />
            <Kpi label="Units sold" value={String(a.units)} />
            <Kpi label="Gross sales" value={money(a.gross)} extra={<span className="text-xs text-cmd-grey">items before discounts</span>} />
            <Kpi label="Net sales" value={money(a.net)} extra={<span className="text-xs text-cmd-grey">after discounts, less delivery</span>} />
            <Kpi label="Discounts" value={money(a.discounts)} />
            <Kpi label="Paid so far" value={money(a.paid)} extra={<span className="text-xs text-cmd-grey">{money(a.total - a.paid)} awaiting payment</span>} />
          </div>

          <Panel className="p-4">
            <SectionTitle>Sales over time</SectionTitle>
            <div className="h-64">
              <ResponsiveContainer>
                <AreaChart data={a.days} margin={{ left: -12, right: 4, top: 6 }}>
                  <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.blue} stopOpacity={0.4} /><stop offset="1" stopColor={C.blue} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#222" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: C.grey, fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tick={{ fill: C.grey, fontSize: 11 }} tickLine={false} axisLine={false} width={56} />
                  <Tooltip {...tip} formatter={(v: number, n: string) => (n === 'revenue' ? [money(v), 'Sales'] : [v, 'Orders'])} />
                  <Area type="monotone" dataKey="revenue" stroke={C.blue} strokeWidth={2} fill="url(#rev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-4">
              <SectionTitle>Best sellers</SectionTitle>
              {a.top.length === 0 ? <p className="text-sm text-cmd-grey">No sales in this period.</p> : (
                <ol className="space-y-2.5">
                  {a.top.map(([name, v], i) => (
                    <li key={name}>
                      <div className="flex items-center justify-between gap-2 text-sm"><span className="truncate"><span className="mr-2 font-mono text-cmd-grey">{i + 1}</span>{name}</span><span className="shrink-0 font-semibold">{money(v.revenue)}</span></div>
                      <div className="mt-1 flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cmd-graphite"><div className="h-full rounded-full bg-cmd-coral" style={{ width: `${(v.revenue / a.top[0][1].revenue) * 100}%` }} /></div><span className="w-14 text-right text-xs text-cmd-grey">{v.units} sold</span></div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
            <Panel className="p-4">
              <SectionTitle>Sales by collection</SectionTitle>
              {a.cats.length === 0 ? <p className="text-sm text-cmd-grey">No sales in this period.</p> : (
                <div style={{ height: Math.max(160, a.cats.length * 38) }}>
                  <ResponsiveContainer>
                    <BarChart data={a.cats} layout="vertical" margin={{ left: 0, right: 12 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fill: C.ivory, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <Tooltip {...tip} formatter={(v: number) => [money(v), 'Sales']} />
                      <Bar dataKey="revenue" fill={C.cyan} radius={[0, 6, 6, 0]} barSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-4">
              <SectionTitle>Customers</SectionTitle>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div><p className="font-display text-2xl font-bold">{a.buyers}</p><p className="text-xs text-cmd-grey">bought in period</p></div>
                <div><p className="font-display text-2xl font-bold text-cmd-blue">{a.newCustomers}</p><p className="text-xs text-cmd-grey">first-time</p></div>
                <div><p className="font-display text-2xl font-bold text-cmd-cyan">{a.returningBuyers}</p><p className="text-xs text-cmd-grey">returning</p></div>
              </div>
            </Panel>
            <Panel className="p-4" >
              <SectionTitle>Conversion & traffic</SectionTitle>
              <NotConnected title="Not connected">smugpara.com doesn&rsquo;t record visits, so conversion rate and sessions can&rsquo;t be shown honestly. Turning on Cloudflare Web Analytics (free) would give visit counts; see Connection &amp; Help.</NotConnected>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}

function Kpi({ label, value, extra }: { label: string; value: string; extra?: React.ReactNode }) {
  return <Panel className="p-3.5"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-cmd-grey">{label}</p><p className="mt-1 font-display text-xl font-bold">{value}</p>{extra}</Panel>
}
