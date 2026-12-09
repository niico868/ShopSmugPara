// PRODUCTS: the catalogue, straight from the shop's products table.
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowUpDown, BarChart3, ChevronRight, Plus, Search, ShoppingBag, Star } from 'lucide-react'
import { cx, money } from '../../../lib/format'
import type { Product } from '../../../lib/types'
import { useCommand, productPerf, saleEnded } from './data'
import { BtnLink, EmptyState, In, ListSkeleton, PageHero, Pill, Sel, Tabs, Panel } from './ui'
import { ProductThumb } from './ItemThumb'

type F = 'all' | 'active' | 'draft' | 'featured' | 'drops' | 'ended'
type S = 'recent' | 'best' | 'revenue' | 'price_hi' | 'price_lo' | 'az'
const MATCH: Record<F, (p: Product) => boolean> = {
  all: () => true,
  active: (p) => p.active && !saleEnded(p),
  draft: (p) => !p.active,
  featured: (p) => p.featured,
  drops: (p) => !!p.sale_ends_at && !saleEnded(p),
  ended: (p) => saleEnded(p),
}

export const sku = (p: Pick<Product, 'slug'>) => 'SP-' + p.slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 18)

export default function Products() {
  const { products, orders } = useCommand()
  const perf = useMemo(() => productPerf(orders), [orders])
  const [params, setParams] = useSearchParams()
  const f = (params.get('f') as F) || 'all'
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<S>('recent')
  const [cat, setCat] = useState(params.get('c') ?? '')
  const nav = useNavigate()
  const priceMode = params.get('focus') === 'price'

  const cats = useMemo(() => [...new Set((products ?? []).map((p) => p.category))].sort(), [products])
  const list = useMemo(() => {
    if (!products) return null
    const s = q.trim().toLowerCase()
    const out = products.filter((p) => MATCH[f](p) && (!cat || p.category === cat) && (!s || [p.name, p.slug, p.category, sku(p)].some((v) => v.toLowerCase().includes(s))))
    const u = (p: Product) => perf.get(p.id)?.units ?? 0
    const r = (p: Product) => perf.get(p.id)?.revenue ?? 0
    const by: Record<S, (a: Product, b: Product) => number> = {
      recent: (a, b) => b.created_at.localeCompare(a.created_at),
      best: (a, b) => u(b) - u(a), revenue: (a, b) => r(b) - r(a),
      price_hi: (a, b) => b.price - a.price, price_lo: (a, b) => a.price - b.price, az: (a, b) => a.name.localeCompare(b.name),
    }
    return out.sort(by[sort])
  }, [products, perf, f, q, sort, cat])

  const n = (k: F) => products?.filter(MATCH[k]).length ?? 0
  const totalRev = [...perf.values()].reduce((s, p) => s + p.revenue, 0)
  const totalUnits = [...perf.values()].reduce((s, p) => s + p.units, 0)

  const status = (p: Product) => !p.active ? <Pill tone="amber">Draft</Pill> : saleEnded(p) ? <Pill tone="grey">Sale ended</Pill> : p.sale_ends_at ? <Pill tone="cyan">Live drop</Pill> : <Pill tone="green">Active</Pill>

  return (
    <div>
      <PageHero title="Products" sub="Manage your collection" image="/products/frtb-tee-gold-front.jpg" imagePos="85% 45%">
        <BtnLink to="/admin/products/new" size="lg"><Plus size={16} /> Add product</BtnLink>
      </PageHero>

      {priceMode && <p className="mb-3 rounded-xl border border-cmd-blue/40 bg-cmd-blue/10 px-3 py-2 text-sm text-cmd-ivory/90">Tap a product to change its price, then <b>Save changes</b>. The new price goes live on smugpara.com straight away.</p>}

      <div className="mb-3">
        <Tabs value={f} onChange={(v) => setParams(v === 'all' ? {} : { f: v })} items={[
          { id: 'all', label: 'All products', count: n('all') }, { id: 'active', label: 'Active', count: n('active'), dot: '#34d399' },
          { id: 'draft', label: 'Drafts', count: n('draft'), dot: '#929292' }, { id: 'featured', label: 'Featured', count: n('featured'), dot: '#FF5E5B' },
          { id: 'drops', label: 'Live drops', count: n('drops'), dot: '#35D4E8' }, { id: 'ended', label: 'Sale ended', count: n('ended') },
        ]} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative min-w-[200px] flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-cmd-grey" />
          <In value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="!pl-10" />
        </label>
        <Sel value={cat} onChange={(e) => setCat(e.target.value)} className="!w-auto" aria-label="Collection">
          <option value="">All collections</option>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </Sel>
        <label className="relative">
          <ArrowUpDown size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cmd-grey" />
          <Sel value={sort} onChange={(e) => setSort(e.target.value as S)} className="!w-auto !pl-9" aria-label="Sort">
            <option value="recent">Recently added</option><option value="best">Best selling</option><option value="revenue">Highest revenue</option>
            <option value="price_hi">Price: high to low</option><option value="price_lo">Price: low to high</option><option value="az">A to Z</option>
          </Sel>
        </label>
      </div>

      {!list ? <ListSkeleton /> : list.length === 0 ? (
        <EmptyState title={products?.length ? 'No products match' : 'No products yet'} action={<BtnLink to="/admin/products/new"><Plus size={16} /> Add your first product</BtnLink>}>
          {products?.length ? 'Try another filter.' : 'Add a tee with its photos, price and sizes, then publish it to smugpara.com.'}
        </EmptyState>
      ) : (
        <div className="space-y-2.5">
          {list.map((p) => {
            const pf = perf.get(p.id)
            return (
              <button key={p.id} onClick={() => nav(`/admin/products/${p.id}`)} className={cx('cmd-panel flex w-full items-center gap-3 p-2.5 pr-3 text-left transition hover:border-cmd-grey', !p.active && 'opacity-70')}>
                <div className="relative">
                  <ProductThumb src={p.image_url} className="h-[72px] w-[72px] sm:h-24 sm:w-24" />
                  {p.featured && <Star size={15} className="absolute left-1.5 top-1.5 fill-cmd-coral text-cmd-coral drop-shadow" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-semibold text-cmd-ivory sm:text-lg">{p.name}</p>
                  <p className="truncate text-xs text-cmd-grey">{p.category}<span className="max-sm:hidden"> • <span className="font-mono">{sku(p)}</span></span></p>
                  <p className="mt-1 flex items-center gap-1.5 truncate whitespace-nowrap text-xs text-cmd-ivory/75"><BarChart3 size={13} className="shrink-0" /> {pf?.units ?? 0} sold <span className="text-cmd-grey">·</span> {money(pf?.revenue ?? 0)}</p>
                  <p className="hidden text-[11px] text-cmd-grey sm:block">{p.sizes.join(' · ')}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {status(p)}
                  <p className="whitespace-nowrap font-display text-sm font-bold sm:text-lg">{money(p.price)}</p>
                </div>
                <ChevronRight size={18} className="hidden shrink-0 text-cmd-grey sm:block" />
              </button>
            )
          })}
        </div>
      )}

      {products && (
        <Panel className="mt-5 grid grid-cols-3 divide-x divide-cmd-line p-4 text-center">
          <div><p className="text-xs text-cmd-grey">Total products</p><p className="font-display text-2xl font-bold">{products.length}</p></div>
          <div><p className="text-xs text-cmd-grey">Units sold</p><p className="font-display text-2xl font-bold">{totalUnits}</p></div>
          <div><p className="flex items-center justify-center gap-1 text-xs text-cmd-grey"><ShoppingBag size={13} className="text-cmd-blue" /> Product sales</p><p className="font-display text-xl font-bold sm:text-2xl">{money(totalRev)}</p></div>
        </Panel>
      )}
      <p className="mt-2 text-[11px] text-cmd-grey">Sales figures count shop tees in orders that aren&rsquo;t cancelled or refunded. Custom designs are counted in Analytics. <Link to="/admin/analytics" className="text-cmd-blue">Analytics →</Link></p>
    </div>
  )
}
