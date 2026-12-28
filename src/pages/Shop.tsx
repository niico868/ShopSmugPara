import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Search, X } from 'lucide-react'
import { listProducts } from '../lib/api'
import type { Product } from '../lib/types'
import { ProductCard } from '../components/ProductCard'
import { saleEnded } from '../components/SaleTimer'
import { byColour } from '../lib/teeColour'
import { Empty, PageLoader, Select, inputCls } from '../components/ui'
import { cx } from '../lib/format'
import { huntSpot } from '../lib/contraband'
import { sfx } from '../lib/feedback'

import { CHARACTER_CATEGORY } from '../lib/character'
import { usePhone } from '../lib/usePhone'
import { PhoneGrid } from '../components/phone/PhoneGrid'

/** The four sort choices, with the short names the phone's sort button shows. */
const SORTS = [
  { v: 'new', label: 'Newest', short: 'Newest' },
  { v: 'low', label: 'Price: low to high', short: 'Price low' },
  { v: 'high', label: 'Price: high to low', short: 'Price high' },
  { v: 'name', label: 'Name', short: 'A to Z' },
]

export default function Shop() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [sort, setSort] = useState('new')
  const phone = usePhone()
  // Character Tees sell on their own page (/character), where customers add their photos.
  useEffect(() => { listProducts().then((all) => setProducts(all.filter((p) => p.category !== CHARACTER_CATEGORY))).catch(() => setProducts([])) }, [])

  const cats = useMemo(() => ['All', ...new Set((products ?? []).map((p) => p.category))], [products])
  const shown = useMemo(() => {
    let list = (products ?? []).filter((p) => (cat === 'All' || p.category === cat) && (p.name + p.description).toLowerCase().includes(q.toLowerCase()))
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    // Newest keeps the tees of one colour together (black, then white...), as the grouped shop did (owner, 2 Dec 2026).
    if (sort === 'new') list = byColour(list).flatMap((g) => g.items)
    // Closed drops go after everything that can still be bought (audit ticket 20).
    return [...list.filter((p) => !saleEnded(p)), ...list.filter((p) => saleEnded(p))]
  }, [products, q, cat, sort])

  const total = products?.length ?? 0
  const filtered = q.trim() !== '' || cat !== 'All'

  // Phones (owner, 28 Dec 2026, after BAAD Clothing): the same look as the phone home page. A short title, then the
  // search, sort and categories in a strip that sticks under the site header, so they stay in reach while scrolling.
  if (phone) return (
    <div className="pb-12">
      <section className="px-4 pt-5">
        <h1 {...huntSpot('shop-title')} className="w-max max-w-full font-poster text-3xl uppercase leading-none">The shop</h1>
        <p className="mt-2 text-[13px] leading-snug text-ink-400">
          {filtered ? `${shown.length} of ${total} designs` : `${total} designs, printed to order.`}
        </p>
      </section>
      <div className="sticky top-16 z-30 mt-3 border-b border-black/10 bg-white px-4 py-3">
        <div className="flex gap-2">
          <div {...huntSpot('shop-search')} className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
            {/* 16px text, so iPhones don't zoom in when the box is tapped. */}
            <input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search designs" aria-label="Search designs"
              className="h-10 w-full rounded-full border border-ink-700 bg-ink-900 pl-9 pr-9 text-base text-black outline-none transition placeholder:text-ink-400 focus:border-acid [&::-webkit-search-cancel-button]:hidden" />
            {q && (
              <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-ink-400"><X size={15} /></button>
            )}
          </div>
          {/* A small sort button: the real (invisible) menu sits on top of it, so tapping opens the phone's own picker. */}
          <label className="relative flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-ink-700 px-3.5 text-xs font-semibold uppercase tracking-wider">
            <ArrowUpDown size={14} />
            <span>{SORTS.find((s) => s.v === sort)?.short}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort designs" className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 text-base">
              {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
            </select>
          </label>
        </div>
        {cats.length > 2 && (
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {cats.map((c) => (
              <button key={c} onClick={() => { if (c !== cat) sfx('select'); setCat(c) }} aria-pressed={c === cat}
                className={cx('h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-semibold uppercase tracking-wider transition active:scale-95', c === cat ? 'bg-black text-white' : 'bg-ink-800 text-ink-200')}>{c}</button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-5 px-4">
        {!products ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-square animate-pulse bg-ink-900" />)}
          </div>
        ) : shown.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sm font-semibold">No designs match</p>
            <p className="mt-1 text-[13px] text-ink-400">Try another search or category.</p>
            <button onClick={() => { setQ(''); setCat('All') }} className="mt-4 h-10 rounded-full bg-black px-5 text-xs font-semibold uppercase tracking-wider text-white active:scale-95">Show all designs</button>
          </div>
        ) : <PhoneGrid products={shown} />}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 md:py-12">
      <h1 {...huntSpot('shop-title')} className="w-max max-w-full font-poster text-4xl md:text-6xl">The shop</h1>
      <p className="mt-2 text-ink-400">{products?.length ?? 0} designs, printed to order.</p>
      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <div {...huntSpot('shop-search')} className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search designs" className={cx(inputCls, 'pl-10')} />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {cats.map((c) => (
            <button key={c} onClick={() => { if (c !== cat) sfx('select'); setCat(c) }} aria-pressed={c === cat} className={cx('whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition active:scale-95', c === cat ? 'bg-black text-white' : 'bg-ink-800 text-ink-200 hover:bg-ink-700')}>{c}</button>
          ))}
        </div>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} className="md:w-48">
          <option value="new">Newest</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
          <option value="name">Name</option>
        </Select>
      </div>
      <div className="mt-6 md:mt-10">
        {!products ? <PageLoader /> : shown.length === 0 ? <Empty title="No designs match">Try another search or category.</Empty> : (
          // Computers: one continuous grid, so a colour with a single tee no longer leaves a row with one card (audit ticket 20).
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {shown.map((p, i) => <ProductCard key={p.id} product={p} delay={i} />)}
          </div>
        )}
      </div>
    </div>
  )
}
