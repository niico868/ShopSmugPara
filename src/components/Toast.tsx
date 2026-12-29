import { create } from 'zustand'
import { cx } from '../lib/format'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import { sfx } from '../lib/feedback'
import { useCart } from '../store/cart'

type Kind = 'success' | 'error' | 'info'
interface T { id: number; kind: Kind; text: string }
const useToasts = create<{ list: T[]; push: (k: Kind, t: string) => void; drop: (id: number) => void }>((set) => ({
  list: [],
  push: (kind, text) => {
    if (kind !== 'info') sfx(kind)
    const id = Date.now() + Math.random()
    set((s) => ({ list: [...s.list, { id, kind, text }] }))
    setTimeout(() => set((s) => ({ list: s.list.filter((t) => t.id !== id) })), kind === 'error' ? 9000 : 7000)
  },
  drop: (id) => set((s) => ({ list: s.list.filter((t) => t.id !== id) })),
}))

export const toast = {
  success: (t: string) => useToasts.getState().push('success', t),
  error: (t: string) => useToasts.getState().push('error', t),
  info: (t: string) => useToasts.getState().push('info', t),
}

const icons = { success: CheckCircle2, error: AlertTriangle, info: Info }

export function Toaster() {
  const { list, drop } = useToasts()
  // While the bag is open its Checkout button sits at the bottom, so messages move to the top (audit ticket 6).
  const bagOpen = useCart((s) => s.open)
  return (
    <div className={cx('pointer-events-none fixed right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2', bagOpen ? 'top-4' : 'bottom-4')}>
      {list.map((t) => {
        const Icon = icons[t.kind]
        return (
          <div key={t.id} className={cx(t.kind === 'error' ? 'animate-rise' : 'animate-float-away', 'pointer-events-auto flex items-start gap-3 rounded-xl border border-ink-700 bg-ink-900/95 p-3 shadow-2xl backdrop-blur')}>
            <Icon size={18} className={t.kind === 'error' ? 'text-flame' : 'text-acid'} />
            <p className="flex-1 text-sm">{t.text}</p>
            <button onClick={() => drop(t.id)} className="text-ink-400 hover:text-black" aria-label="Dismiss"><X size={16} /></button>
          </div>
        )
      })}
    </div>
  )
}
