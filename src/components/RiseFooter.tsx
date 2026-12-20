import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { GlowField } from './GlowField'
import { cx } from '../lib/format'

/**
 * The site footer's stage (owner, 20 Dec 2026, after the Tagion footer on Dribbble):
 * - as you scroll down to it, the footer rises up into place and its terracotta glow climbs from the bottom edge;
 * - once it's in view, every piece marked with `phase(i)` "teleports" in, one after another: it beams in from a thin
 *   line, blurred and split into coral and terracotta, then settles sharp;
 * - the glow's wave and halo follow the mouse (or a finger on phones).
 * Reduced motion: no rise, no teleport, a still glow.
 */
export function RiseFooter({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement | null>(null)
  const power = useRef(0)
  const [armed, setArmed] = useState(false)
  const [landed, setLanded] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { power.current = 1; return }
    setArmed(true)
    let raf = 0
    const measure = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 when the footer's top edge is at the bottom of the screen, 1 once it has come most of the way up.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (Math.min(r.height, vh) * 0.85)))
      power.current = p
      el.style.setProperty('--rise', p.toFixed(3))
      if (p > 0.18) setLanded(true)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])

  return (
    <footer ref={ref} className={cx('rise-footer relative isolate overflow-hidden bg-black text-white', armed && 'is-armed', landed && 'is-in', className)}>
      <div aria-hidden className="glow-fallback-footer pointer-events-none absolute inset-0 -z-10">
        <GlowField mode="footer" pointerTarget={ref} powerRef={power} />
      </div>
      <div className="rise-footer__body">{children}</div>
    </footer>
  )
}

/** Marks a footer piece to teleport in; `i` sets its place in the queue. */
export const phase = (i: number) => ({ 'data-phase': '', style: { '--i': i } as CSSProperties })
