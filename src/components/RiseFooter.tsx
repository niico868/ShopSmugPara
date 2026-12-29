import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { GlowField } from './GlowField'
import { cx } from '../lib/format'

/**
 * The site footer's stage (owner, 20 Dec 2026, after the Tagion footer on Dribbble and "pop up" scroll footers).
 * Everything in it runs on one system, driven by two inputs: how far the footer has risen (scroll) and where the
 * pointer is.
 * - Rise: as you scroll down to it the footer rises into place; its columns come up at different depths, the
 *   terracotta glow climbs from the bottom edge, and the big wordmark bends up into its arch.
 * - Arrival: once it's in view, every piece marked with `phase(i)` "teleports" in, one after another.
 * - Pointer: the glow's wave follows it (higher pointer, higher wave); the columns shift a little in depth; and any
 *   piece near the pointer is drawn towards it and lights up in coral, like it's catching the glow.
 * Reduced motion: no rise, no teleport, no pointer effects, a still glow.
 */
export function RiseFooter({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement | null>(null)
  const power = useRef(0)
  const [armed, setArmed] = useState(false)
  const [landed, setLanded] = useState(false)
  const [settled, setSettled] = useState(false)

  // Once every piece has teleported in, switch the entrance off, so a piece that moves to another column on a short
  // window (lib/useFooterFit) glides there instead of beaming in again.
  useEffect(() => {
    if (!landed) return
    const t = window.setTimeout(() => setSettled(true), 2800)
    return () => window.clearTimeout(t)
  }, [landed])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const arches = () => el.querySelectorAll<SVGPathElement>('[data-arch]')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      power.current = 1
      arches().forEach((a) => bend(a, 1))
      return
    }
    setArmed(true)

    // --- Scroll: the rise -------------------------------------------------------------------------------------
    let scrollRaf = 0
    const measure = () => {
      scrollRaf = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 when the footer's top edge is at the bottom of the screen, 1 once it has come most of the way up.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (Math.min(r.height, vh) * 0.85)))
      power.current = p
      el.style.setProperty('--rise', p.toFixed(3))
      arches().forEach((a) => bend(a, p))
      if (p > 0.18) setLanded(true)
      rects = null
    }
    const onScroll = () => { if (!scrollRaf) scrollRaf = requestAnimationFrame(measure) }

    // --- Pointer: depth, pull and light ------------------------------------------------------------------------
    // Positions are relative to the footer. The pointer is eased so everything glides rather than jumps.
    const target = { x: 0, y: 0, on: false }
    const cur = { x: 0, y: 0, on: 0 }
    let pieces: HTMLElement[] = []
    let rects: { cx: number; cy: number }[] | null = null
    const cacheRects = () => {
      pieces = Array.from(el.querySelectorAll<HTMLElement>('[data-phase]'))
      const f = el.getBoundingClientRect()
      rects = pieces.map((n) => { const b = n.getBoundingClientRect(); return { cx: b.left + b.width / 2 - f.left, cy: b.top + b.height / 2 - f.top } })
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = 1 - Math.pow(0.004, dt)
      cur.x += (target.x - cur.x) * k
      cur.y += (target.y - cur.y) * k
      cur.on += ((target.on ? 1 : 0) - cur.on) * k
      const w = el.clientWidth, h = el.clientHeight
      el.style.setProperty('--px', (((cur.x / w) - 0.5) * 2 * cur.on).toFixed(3))
      el.style.setProperty('--py', (((cur.y / h) - 0.5) * 2 * cur.on).toFixed(3))
      if (!rects) cacheRects()
      const reach = Math.max(160, Math.min(260, w * 0.2))
      pieces.forEach((n, i) => {
        const r = rects![i]
        const dx = cur.x - r.cx, dy = cur.y - r.cy
        const d = Math.hypot(dx, dy)
        const near = Math.pow(Math.max(0, 1 - d / reach), 2) * cur.on
        n.style.setProperty('--near', near.toFixed(3))
        n.style.setProperty('--mx', (d ? (dx / d) * near * 7 : 0).toFixed(2))
        n.style.setProperty('--my', (d ? (dy / d) * near * 5 : 0).toFixed(2))
      })
      const settled = Math.abs(target.x - cur.x) < 0.5 && Math.abs(target.y - cur.y) < 0.5 && Math.abs((target.on ? 1 : 0) - cur.on) < 0.01
      raf = settled ? 0 : requestAnimationFrame(tick)
    }
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    const onMove = (e: PointerEvent) => {
      const f = el.getBoundingClientRect()
      target.x = e.clientX - f.left
      target.y = e.clientY - f.top
      if (!target.on) { cur.x = target.x; cur.y = target.y }
      target.on = true
      wake()
    }
    const onLeave = () => { target.on = false; wake() }
    const onRelayout = () => { rects = null }

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('footer:relayout', onRelayout)
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(scrollRaf); cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll)
      window.removeEventListener('footer:relayout', onRelayout)
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onMove); el.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <footer ref={ref} className={cx('rise-footer relative isolate overflow-hidden bg-black text-white', armed && 'is-armed', landed && 'is-in', settled && 'is-settled', className)}>
      <div aria-hidden className="glow-fallback-footer pointer-events-none absolute inset-0 -z-10">
        <GlowField mode="footer" pointerTarget={ref} powerRef={power} />
      </div>
      <div className="rise-footer__body">{children}</div>
    </footer>
  )
}

/** Marks a footer piece to teleport in and catch the pointer's light; `i` sets its place in the queue. */
export const phase = (i: number) => ({ 'data-phase': '', style: { '--i': i } as CSSProperties })

/** Marks a footer column to sit at a depth: bigger `d` moves more with the pointer and rises from further down. */
export const depth = (d: number) => ({ 'data-depth': '', style: { '--d': d } as CSSProperties })

// The wordmark's baseline: flat-ish while the footer is still coming up, a gentle upward arch once it's in place.
// `sx` is the wordmark's horizontal squeeze (see ArchWordmark): the arch is drawn that much wider so that, once the
// whole word is squeezed, it lands back on the same curve.
const archPath = (p: number, sx = 1) => {
  const lift = 6 + 24 * p
  const x = (n: number) => +(n / sx).toFixed(2)
  return `M ${x(20)} 185 Q ${x(500)} ${185 - lift * 2} ${x(980)} 185`
}

/** Sets an arch path to the footer's rise `p`, keeping the wordmark's squeeze. */
const bend = (a: SVGPathElement, p: number) => {
  a.dataset.p = String(p)
  a.setAttribute('d', archPath(p, Number(a.dataset.sx) || 1))
}

const WORD = 'Smugglers Paradise'
/** How much of the 1000-wide box the word spans (about 78%, a little smaller with clear space each side: owner, 25 Dec 2026), and the size it is set at. */
const SPAN = 780
const SIZE = 150
/** The word's natural length at SIZE in the brand font, so the first paint is right before it's measured. */
const NATURAL = 1117

/**
 * The big name at the bottom, set along an upward arch. Each letter lights up in turn as the footer lands.
 *
 * The word is fitted by measuring it, not with SVG's textLength: Safari on iPhone ignores textLength, so the word ran
 * past both ends of the arch and showed cropped and off-centre (owner, iPhone 12 mini, 28 Dec 2026). Now the word is
 * set at its natural width, the whole drawing is squeezed sideways to SPAN, and it starts exactly where it centres
 * on the arch, so every browser draws the whole name, centred, at every screen width.
 */
export function ArchWordmark() {
  const probe = useRef<SVGTextElement>(null)
  const arch = useRef<SVGPathElement>(null)
  const [fit, setFit] = useState({ sx: SPAN / NATURAL, start: 18 })

  useLayoutEffect(() => {
    let gone = false
    const run = () => {
      const t = probe.current, a = arch.current
      if (gone || !t || !a) return
      const natural = t.getComputedTextLength()
      if (!natural) return
      const sx = SPAN / natural
      a.dataset.sx = String(sx)
      bend(a, Number(a.dataset.p ?? 1))
      // Centre along the finished arch (the rise only changes its length by a pixel or two).
      const full = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      full.setAttribute('d', archPath(1, sx))
      const start = Math.max(0, (full.getTotalLength() - natural) / 2)
      setFit((f) => (Math.abs(f.sx - sx) < 1e-4 && Math.abs(f.start - start) < 0.1 ? f : { sx, start }))
    }
    run()
    const fonts = document.fonts
    fonts?.ready.then(run).catch(() => {})
    fonts?.addEventListener?.('loadingdone', run)
    window.addEventListener('resize', run)
    return () => { gone = true; fonts?.removeEventListener?.('loadingdone', run); window.removeEventListener('resize', run) }
  }, [])

  return (
    <svg viewBox="0 30 1000 170" aria-hidden className="footer-wordmark mx-auto block w-full max-w-[1400px] select-none overflow-visible">
      <defs>
        <path id="footer-arch" ref={arch} data-arch data-sx={fit.sx} d={archPath(1, fit.sx)} />
        <linearGradient id="footer-ink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#FFDEC7" />
        </linearGradient>
      </defs>
      {/* Measures the word at its natural width; never shown. */}
      <text ref={probe} className="font-pirate" fontSize={SIZE} visibility="hidden" x="0" y="0">{WORD}</text>
      <g transform={`scale(${fit.sx.toFixed(5)} 1)`}>
        <text className="font-pirate" fill="url(#footer-ink)" fontSize={SIZE}>
          <textPath href="#footer-arch" startOffset={fit.start.toFixed(2)}>
            {WORD.split('').map((c, i) => <tspan key={i} className="footer-letter" style={{ '--l': i } as CSSProperties}>{c}</tspan>)}
          </textPath>
        </text>
      </g>
    </svg>
  )
}
