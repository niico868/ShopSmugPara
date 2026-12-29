import { createPortal } from 'react-dom'
import { Loader2, Lock } from 'lucide-react'
import { cx, money } from '../../lib/format'
import { Tick } from '../Feedback'

/**
 * Phones: the Place order button stays at the bottom of the screen, in thumb reach, with what is paid now above it.
 * It belongs to the checkout form through `form`, so it runs the same checks and the same submit as the button on
 * computers. It slides away while the keyboard is up, so it never covers the field being typed in.
 * Portalled to <body>: the page sits inside an animated wrapper, which would pin a fixed bar to it instead of the screen.
 */
export function CheckoutPhoneBar({ form, total, payNow, busy, hidden }: { form: string; total: number; payNow: number; busy: boolean; hidden: boolean }) {
  return createPortal(
    <div className={cx('fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] md:hidden', hidden && 'pointer-events-none translate-y-full')}>
      <p className="mb-2 flex items-center justify-between gap-3 text-xs text-ink-400">
        <span>{payNow < total ? 'Deposit to pay now' : 'To pay now'}, by bank transfer</span>
        <Tick value={payNow} className="text-sm font-semibold text-black">{money(payNow)}</Tick>
      </p>
      <button type="submit" form={form} disabled={busy}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black text-sm font-bold uppercase tracking-[.15em] text-white transition active:scale-[.98] disabled:opacity-60">
        {busy ? <><Loader2 size={16} className="animate-spin" /> Placing order…</> : <><Lock size={15} /> Place order · {money(total)}</>}
      </button>
    </div>,
    document.body,
  )
}
