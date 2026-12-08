// SMUGPARA COMMAND design system: dark charcoal surfaces, coral for actions, Caribbean blue for data, ivory type.
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, X } from 'lucide-react'
import { cx } from '../../../lib/format'
import type { OrderStatus, PaymentStatus } from '../../../lib/types'

export const C = { black: '#090909', char: '#171717', graphite: '#222222', line: '#2c2c2c', blue: '#5CAEDB', cyan: '#35D4E8', coral: '#FF5E5B', ivory: '#E8DFD0', grey: '#929292' }

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'coral' | 'blue' | 'ghost' | 'outline' | 'danger'; size?: 'sm' | 'md' | 'lg'; busy?: boolean }
export const btnCls = (tone: BtnProps['tone'] = 'coral', size: BtnProps['size'] = 'md') => cx(
  'inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition duration-150 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50',
  size === 'sm' && 'px-3 py-1.5 text-xs',
  size === 'md' && 'px-4 py-2.5 text-sm',
  size === 'lg' && 'px-5 py-3 text-sm uppercase tracking-[.12em]',
  tone === 'coral' && 'bg-cmd-coral text-cmd-black shadow-[0_8px_24px_-12px_rgba(255,94,91,.8)] hover:brightness-110',
  tone === 'blue' && 'bg-cmd-blue/90 text-cmd-black hover:bg-cmd-blue',
  tone === 'ghost' && 'text-cmd-ivory/80 hover:bg-white/5 hover:text-cmd-ivory',
  tone === 'outline' && 'border border-cmd-line bg-cmd-char text-cmd-ivory hover:border-cmd-grey',
  tone === 'danger' && 'border border-cmd-coral/40 bg-cmd-coral/10 text-cmd-coral hover:bg-cmd-coral hover:text-cmd-black',
)
export function Btn({ tone, size, busy, className, children, disabled, ...p }: BtnProps) {
  return (
    <button {...p} disabled={disabled || busy} className={cx(btnCls(tone, size), className)}>
      {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  )
}
export function BtnLink({ to, tone, size, className, children }: { to: string; tone?: BtnProps['tone']; size?: BtnProps['size']; className?: string; children: ReactNode }) {
  return <Link to={to} className={cx(btnCls(tone, size), className)}>{children}</Link>
}

// ---------------------------------------------------------------------------
// Surfaces + type
// ---------------------------------------------------------------------------
export function Panel({ className, children, as: As = 'div', id }: { className?: string; children: ReactNode; as?: 'div' | 'section'; id?: string }) {
  return <As id={id} className={cx('cmd-panel', className)}>{children}</As>
}

export function SectionTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-3 flex items-end justify-between gap-3', className)}>
      <h2 className="font-display text-xl font-bold tracking-tight text-cmd-ivory sm:text-2xl">{children}</h2>
      {action}
    </div>
  )
}

export const Eyebrow = ({ children, className }: { children: ReactNode; className?: string }) =>
  <p className={cx('text-[10px] font-semibold uppercase tracking-[.28em] text-cmd-grey', className)}>{children}</p>

/** Editorial page header with an optional photo on the right, like the reference screens. */
export function PageHero({ title, sub, image, children, imagePos = 'right center' }: { title: string; sub: string; image?: string; children?: ReactNode; imagePos?: string }) {
  return (
    <div className="relative -mx-4 mb-5 overflow-hidden border-b border-cmd-line sm:mx-0 sm:rounded-2xl sm:border">
      {image && <img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80" style={{ objectPosition: imagePos }} />}
      <div className="cmd-grain absolute inset-0" />
      <div className="cmd-hero-fade absolute inset-0" />
      <div className="relative px-5 py-7 sm:px-8 sm:py-10">
        <h1 className="font-poster text-[34px] uppercase leading-none text-cmd-ivory sm:text-5xl">{title}</h1>
        <span className="mt-3 block h-[3px] w-24 rounded-full bg-cmd-coral" />
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[.3em] text-cmd-ivory/85">{sub}</p>
        {children && <div className="mt-5">{children}</div>}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------
export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="cmd-label">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-cmd-grey">{hint}</span>}
    </label>
  )
}
export const In = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx('cmd-input', p.className)} />
export const Area = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx('cmd-input min-h-[100px]', p.className)} />
export const Sel = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx('cmd-input', p.className)} />

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center justify-between gap-4 rounded-xl border border-cmd-line bg-black/30 px-4 py-3 text-left">
      <span>
        <span className="block text-sm font-semibold text-cmd-ivory">{label}</span>
        {hint && <span className="block text-xs text-cmd-grey">{hint}</span>}
      </span>
      <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition', on ? 'bg-cmd-coral' : 'bg-cmd-line')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-cmd-ivory transition-all', on ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  )
}

/** Pill tabs (All / Active / Drafts…). */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number; dot?: string }[] }) {
  return (
    <div className="cmd-scroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {items.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)} className={cx('flex shrink-0 items-center gap-2 rounded-[10px] border px-3.5 py-2 text-sm font-medium transition',
          value === t.id ? 'border-cmd-coral bg-cmd-coral text-cmd-black' : 'border-cmd-line bg-cmd-char text-cmd-ivory/85 hover:border-cmd-grey')}>
          {t.dot && <span className="h-2 w-2 rounded-full" style={{ background: t.dot }} />}
          {t.label}{t.count !== undefined && <span className={value === t.id ? 'opacity-80' : 'text-cmd-grey'}>({t.count})</span>}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Status pills
// ---------------------------------------------------------------------------
const PILL: Record<string, string> = {
  green: 'border-emerald-400/50 text-emerald-300 bg-emerald-400/10',
  blue: 'border-cmd-blue/60 text-cmd-blue bg-cmd-blue/10',
  cyan: 'border-cmd-cyan/50 text-cmd-cyan bg-cmd-cyan/10',
  amber: 'border-amber-400/60 text-amber-300 bg-amber-400/10',
  coral: 'border-cmd-coral/60 text-cmd-coral bg-cmd-coral/10',
  grey: 'border-cmd-line text-cmd-grey bg-white/5',
  violet: 'border-violet-400/50 text-violet-300 bg-violet-400/10',
}
export function Pill({ tone = 'grey', children, className }: { tone?: keyof typeof PILL | string; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', PILL[tone] ?? PILL.grey, className)}>{children}</span>
}
export const STATUS_TONE: Record<OrderStatus, string> = {
  pending: 'amber', confirmed: 'blue', in_production: 'violet', ready: 'cyan', shipped: 'blue', delivered: 'green', cancelled: 'coral',
}
export const STATUS_WORD: Record<OrderStatus, string> = {
  pending: 'New', confirmed: 'Confirmed', in_production: 'Processing', ready: 'Ready', shipped: 'Shipped', delivered: 'Fulfilled', cancelled: 'Cancelled',
}
export const PAY_TONE: Record<PaymentStatus, string> = { unpaid: 'amber', paid: 'green', refunded: 'grey' }
export const PAY_WORD: Record<PaymentStatus, string> = { unpaid: 'Payment pending', paid: 'Paid', refunded: 'Refunded' }
export const StatusPill = ({ s }: { s: OrderStatus }) => <Pill tone={STATUS_TONE[s]}>{STATUS_WORD[s]}</Pill>
export const PayPill = ({ s }: { s: PaymentStatus }) => <Pill tone={PAY_TONE[s]}>{PAY_WORD[s]}</Pill>

// ---------------------------------------------------------------------------
// Numbers + charts
// ---------------------------------------------------------------------------
export function Delta({ pct, className }: { pct: number | null; className?: string }) {
  if (pct === null || !isFinite(pct)) return <span className={cx('text-xs text-cmd-grey', className)}>no prior data</span>
  const up = pct >= 0
  const I = up ? ArrowUpRight : ArrowDownRight
  return <span className={cx('inline-flex items-center gap-0.5 text-xs font-semibold', up ? 'text-emerald-400' : 'text-cmd-coral', className)}><I size={13} />{up ? '+' : ''}{pct.toFixed(1)}%</span>
}

/** Tiny line chart drawn as SVG so the home screen stays light. */
export function Spark({ data, color = C.blue, className }: { data: number[]; color?: string; className?: string }) {
  const id = 'g' + color.slice(1)
  if (data.length < 2 || data.every((d) => d === 0)) return <svg viewBox="0 0 100 32" className={className}><line x1="0" y1="28" x2="100" y2="28" stroke={C.line} strokeDasharray="3 3" /></svg>
  const max = Math.max(...data), min = Math.min(...data)
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 100, 30 - ((v - min) / (max - min || 1)) * 26])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L100,32 L0,32 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

export function Skel({ className }: { className?: string }) { return <div className={cx('cmd-skel', className)} /> }
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return <div className="space-y-2.5">{Array.from({ length: rows }, (_, i) => <Skel key={i} className="h-[76px]" />)}</div>
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-cmd-line px-6 py-10 text-center">
      <img src="/brand/logo-mark-white.svg" alt="" className="mx-auto mb-3 h-9 opacity-30" />
      <p className="font-display text-lg font-bold text-cmd-ivory">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-sm text-cmd-grey">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** A clear "this isn't connected" notice: never pretend a number exists. */
export function NotConnected({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-cmd-blue/40 bg-cmd-blue/5 p-3.5 text-xs text-cmd-ivory/80">
      <p className="mb-0.5 font-semibold uppercase tracking-[.16em] text-cmd-blue">{title}</p>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dialogs
// ---------------------------------------------------------------------------
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  // Portalled to <body>: the page's fade-in animation makes its own layer, which would trap the dialog under the bottom nav.
  return createPortal(
    <div className="cmd fixed inset-0 z-[60] !min-h-0 !bg-black/70 flex items-end justify-center backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()} className={cx('cmd-panel max-h-[92vh] w-full overflow-y-auto rounded-b-none p-5 animate-page sm:rounded-b-[14px]', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-cmd-ivory">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-cmd-grey hover:bg-white/5 hover:text-cmd-ivory"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Confirm({ open, title, body, confirmLabel, danger, busy, onConfirm, onClose }: { open: boolean; title: string; body: ReactNode; confirmLabel: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="text-sm text-cmd-ivory/80">{body}</div>
      <div className="mt-5 flex justify-end gap-2">
        <Btn tone="ghost" onClick={onClose}>Back</Btn>
        <Btn tone={danger ? 'danger' : 'coral'} busy={busy} onClick={onConfirm}>{confirmLabel}</Btn>
      </div>
    </Sheet>
  )
}
