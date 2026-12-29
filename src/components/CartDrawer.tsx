import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import { useCart, cartCount, cartSubtotal } from '../store/cart'
import { money, cx } from '../lib/format'
import { colorName, READY_TIME } from '../lib/constants'
import { useSettings } from '../lib/settings'
import { Button } from './ui'
import { ItemThumb } from './ItemThumb'
import { Tick } from './Feedback'
import { lessMotion, sfx } from '../lib/feedback'
import { usePhone } from '../lib/usePhone'

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove, lastAdded } = useCart()
  const [leaving, setLeaving] = useState<string | null>(null)
  // The line slides out before it goes.
  const drop = (id: string) => {
    if (lessMotion()) return remove(id)
    setLeaving(id)
    setTimeout(() => { remove(id); setLeaving(null) }, 200)
  }
  const step = (id: string, qty: number) => { sfx('tap'); setQty(id, qty) }
  const { settings } = useSettings()
  const nav = useNavigate()
  const sub = cartSubtotal(items)
  const toFree = Math.max(0, settings.free_shipping_over - sub)
  // Phones: the bag fills the screen, so the page behind it stays still while it is open.
  const phone = usePhone()
  useEffect(() => {
    if (!phone || !open) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [phone, open])

  return (
    <div className={cx('fixed inset-0 z-50 overflow-hidden transition', open ? 'visible' : 'invisible')}>
      <div onClick={() => setOpen(false)} className={cx('absolute inset-0 bg-black/60 transition-opacity', open ? 'opacity-100' : 'opacity-0')} />
      <aside className={cx('absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-ink-800 bg-ink-950 transition-transform duration-300 max-md:max-w-none max-md:border-l-0 max-md:ease-[cubic-bezier(.16,1,.3,1)]', open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center justify-between border-b border-ink-800 p-5 max-md:px-4 max-md:py-2.5">
          <h2 className="font-display text-xl font-bold max-md:text-sm max-md:uppercase max-md:tracking-[.15em]">Your bag{phone && items.length > 0 && <span className="font-normal text-ink-400"> ({cartCount(items)})</span>}</h2>
          <button onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-ink-800 max-md:-mr-2 max-md:p-3" aria-label="Close cart"><X size={18} className="max-md:h-5 max-md:w-5" /></button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="text-ink-400">Your bag is empty.</p>
            <Link to="/shop" onClick={() => setOpen(false)}><Button className="max-md:h-12 max-md:px-8 max-md:text-xs max-md:uppercase max-md:tracking-[.15em]">Start shopping</Button></Link>
          </div>
        ) : (
          <>
            {settings.free_shipping_over > 0 && (
              <div className="border-b border-ink-800 px-5 py-3 text-xs text-ink-400 max-md:px-4">
                {toFree > 0 ? <>Add <b className="text-black">{money(toFree)}</b> more for free delivery.</> : <span className="text-acid">You unlocked free delivery.</span>}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-800">
                  <div className="h-full rounded-full bg-acid transition-all" style={{ width: `${Math.min(100, (sub / settings.free_shipping_over) * 100)}%` }} />
                </div>
              </div>
            )}
            <ul className="flex-1 divide-y divide-ink-800 overflow-y-auto">
              {items.map((it) => (
                <li key={it.id} className={cx('flex gap-4 p-5 transition duration-200 max-md:gap-3 max-md:px-4 max-md:py-4', it.id === lastAdded && 'animate-glow', leaving === it.id && 'translate-x-8 opacity-0')}>
                  <ItemThumb item={it} className="h-24 w-20 shrink-0" />
                  <div className="flex flex-1 flex-col">
                    <div className="flex flex-wrap justify-between gap-x-2">
                      <p className="min-w-0 grow basis-28 font-semibold max-md:text-[13px] max-md:uppercase max-md:leading-tight max-md:tracking-wide max-md:[overflow-wrap:anywhere]">{it.name}</p>
                      <Tick value={it.unit_price * it.qty} className="font-semibold max-md:text-sm">{money(it.unit_price * it.qty)}</Tick>
                    </div>
                    <p className="text-xs text-ink-400 max-md:mt-0.5">{colorName(it.color)} · {it.size}{it.kind === 'custom' && ' · Custom print'}{it.reward && <span className="font-semibold text-acid"> · Reward tee</span>}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      {it.reward ? <span className="text-xs text-ink-400">One reward tee</span> : <div className="flex items-center rounded-full border border-ink-700">
                        <button className="rounded-full p-1.5 transition hover:bg-ink-800 active:scale-90 disabled:opacity-30 max-md:p-[13px]" disabled={it.qty <= 1} onClick={() => step(it.id, it.qty - 1)} aria-label="Decrease"><Minus size={14} /></button>
                        <Tick value={it.qty} className="w-8 text-center text-sm" />
                        <button className="rounded-full p-1.5 transition hover:bg-ink-800 active:scale-90 max-md:p-[13px]" onClick={() => step(it.id, it.qty + 1)} aria-label="Increase"><Plus size={14} /></button>
                      </div>}
                      <button onClick={() => drop(it.id)} className="text-ink-400 transition hover:text-flame active:scale-90 max-md:-mr-3 max-md:rounded-full max-md:p-3" aria-label="Remove"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {/* On phones the Checkout button is full width at the bottom of the screen, in thumb reach, above the iPhone home bar. */}
            <div className="border-t border-ink-800 p-5 max-md:px-4 max-md:pb-[max(1rem,env(safe-area-inset-bottom))] max-md:pt-3">
              <div className="mb-4 flex flex-wrap justify-between text-lg font-bold gap-x-3 max-md:mb-3 max-md:text-base"><span>Subtotal</span><Tick value={sub}>{money(sub)}</Tick></div>
              {phone ? (
                <>
                  <button onClick={() => { setOpen(false); nav('/checkout') }}
                    className="flex h-14 w-full items-center justify-center rounded-full bg-black text-sm font-bold uppercase tracking-[.15em] text-white transition active:scale-[.98]">Checkout · {money(sub)}</button>
                  <p className="mt-2 text-center text-xs text-ink-400">Choose delivery or collection at checkout. Pay by bank transfer.</p>
                  <button onClick={() => setOpen(false)} className="mt-1 w-full py-3 text-xs font-semibold uppercase tracking-[.15em] text-ink-400">Keep shopping</button>
                </>
              ) : <Button size="lg" className="w-full" onClick={() => { setOpen(false); nav('/checkout') }}>Checkout</Button>}
              {items.some((i) => i.kind === 'custom') && <p className="mt-3 text-center text-xs text-ink-400 max-md:mt-1">Custom designs are {READY_TIME}.</p>}
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
