import { useCallback, useState } from 'react'
import type { Product } from '../../lib/types'
import { saleEnded } from '../SaleTimer'
import { PhoneCard } from './PhoneCard'
import { SizeSheet } from './SizeSheet'

/** The phone product grid: two cards a row, pieces you can still buy first, closed drops at the end. */
export function PhoneGrid({ products }: { products: Product[] }) {
  const [adding, setAdding] = useState<Product | null>(null)
  const close = useCallback(() => setAdding(null), [])
  const now = Date.now()
  const sorted = [...products.filter((p) => !saleEnded(p, now)), ...products.filter((p) => saleEnded(p, now))]
  return (
    <>
      <div className="grid grid-cols-2 gap-x-3 gap-y-7">
        {sorted.map((p, i) => <PhoneCard key={p.id} product={p} onAdd={setAdding} eager={i < 4} />)}
      </div>
      <SizeSheet product={adding} onClose={close} />
    </>
  )
}
