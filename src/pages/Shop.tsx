import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { listProducts } from '../lib/api'
import type { Product } from '../lib/types'
import { ColourGroups } from '../components/ColourGroups'
import { Empty, PageLoader, Select, inputCls } from '../components/ui'
import { cx } from '../lib/format'
import { huntSpot } from '../lib/contraband'
import { sfx } from '../lib/feedback'

import { CHARACTER_CATEGORY } from '../lib/character'
import { usePhone } from '../lib/usePhone'
import { PhoneGrid } from '../components/phone/PhoneGrid'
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
    return list
  }, [products, q, cat, sort])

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
          // Phones: one simple grid with Add buttons (owner, 28 Dec 2026). Computers: grouped by tee colour (owner, 2 Dec 2026); the sort applies inside each colour.
          phone ? <PhoneGrid products={shown} /> : <ColourGroups products={shown} />
        )}
      </div>
    </div>
  )
}
