import { useState } from 'react'
import { ChevronDown, ShoppingBag } from 'lucide-react'
import type { OrderItem } from '../../lib/types'
import { colorName } from '../../lib/constants'
import { cx, money } from '../../lib/format'
import { ItemThumb } from '../ItemThumb'
import { Tick } from '../Feedback'

/**
 * Phones: a short order summary at the top of checkout (owner, 28 Dec 2026). Closed, it is one line with the number
 * of pieces and the total; a tap opens the list of what is in the bag. The promo code and the full breakdown stay
 * at the end of the form, right above where the order is placed.
 */
export function CheckoutPhoneSummary({ items, total }: { items: OrderItem[]; total: number }) {
  const [open, setOpen] = useState(false)
  const count = items.reduce((n, i) => n + i.qty, 0)
  return (
    <div className="rounded-2xl border border-ink-800 bg-white md:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="checkout-phone-items"
        className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left">
        <ShoppingBag size={18} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-[.15em]">{open ? 'Hide' : 'Show'} order summary</span>
          <span className="block text-xs text-ink-400">{count} {count === 1 ? 'piece' : 'pieces'}</span>
        </span>
        <Tick value={total} className="font-semibold">{money(total)}</Tick>
        <ChevronDown size={18} className={cx('shrink-0 text-ink-400 transition-transform duration-300', open && 'rotate-180')} />
      </button>
      {/* Opens smoothly to its own height. */}
      <div id="checkout-phone-items" className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.16,1,.3,1)]', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <ul className="min-h-0 space-y-3 overflow-hidden px-4" aria-hidden={!open}>
          {items.map((it, i) => (
            <li key={it.id} className={cx('flex gap-3', i === 0 && 'border-t border-ink-800 pt-3', i === items.length - 1 && 'pb-4')}>
              <ItemThumb item={it} className="h-16 w-14 shrink-0" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold uppercase leading-tight tracking-wide [overflow-wrap:anywhere]">{it.name} <span className="normal-case tracking-normal text-ink-400">× {it.qty}</span></p>
                <p className="mt-0.5 text-xs text-ink-400">{colorName(it.color)} · {it.size}{it.reward && <span className="ml-1 font-semibold text-acid">· Reward</span>}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold">{money(it.qty * it.unit_price)}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
