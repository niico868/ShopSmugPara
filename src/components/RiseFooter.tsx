import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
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

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const arches = () => el.querySelectorAll<SVGPathElement>('[data-arch]')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      power.current = 1
      arches().forEach((a) => a.setAttribute('d', archPath(1)))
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
      arches().forEach((a) => a.setAttribute('d', archPath(p)))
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

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(scrollRaf); cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll)
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onMove); el.removeEventListener('pointerleave', onLeave)
    }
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

/** Marks a footer piece to teleport in and catch the pointer's light; `i` sets its place in the queue. */
export const phase = (i: number) => ({ 'data-phase': '', style: { '--i': i } as CSSProperties })

/** Marks a footer column to sit at a depth: bigger `d` moves more with the pointer and rises from further down. */
export const depth = (d: number) => ({ 'data-depth': '', style: { '--d': d } as CSSProperties })

// The wordmark's baseline: flat-ish while the footer is still coming up, a gentle upward arch once it's in place.
const archPath = (p: number) => {
  const lift = 6 + 24 * p
  return `M 20 185 Q 500 ${185 - lift * 2} 980 185`
}

const WORD = 'Smugglers Paradise'
// How much of the 1000-unit-wide drawing the name may take up. Leaves clear space on both sides so no letter is cut.
const WORD_WIDTH = 780

/**
 * The big name at the bottom, set along an upward arch. Each letter lights up in turn as the footer lands.
 * Phone browsers (Safari on iPhone) ignore `textLength` and centring on curved text, which pushed the first "S" off
 * the left edge. So once the font has loaded we measure the real width of the name, shrink it to fit WORD_WIDTH if
 * needed, and place it in the middle of the arch ourselves.
 */
export function ArchWordmark() {
  const textRef = useRef<SVGTextElement | null>(null)
  const pathRef = useRef<SVGPathElement | null>(null)
  const [fit, setFit] = useState({ size: 120, offset: 0, ready: false })

  useEffect(() => {
    let cancelled = false
    const place = () => {
      const text = textRef.current
      const path = pathRef.current
      if (cancelled || !text || !path) return
      text.setAttribute('font-size', '100')
      const width100 = text.getComputedTextLength()
      if (!width100) return
      const size = Math.min(130, (100 * WORD_WIDTH) / width100)
      const pathLength = path.getTotalLength()
      const width = (width100 * size) / 100
      const offset = Math.max(0, ((pathLength - width) / 2 / pathLength) * 100)
      text.setAttribute('font-size', String(size))
      setFit({ size, offset, ready: true })
    }
    place()
    document.fonts?.ready.then(place)
    return () => { cancelled = true }
  }, [])

  return (
    <svg viewBox="0 30 1000 170" aria-hidden className="footer-wordmark mx-auto block w-full max-w-[1400px] select-none overflow-visible">
      <defs>
        <path ref={pathRef} id="footer-arch" data-arch d={archPath(1)} />
        <linearGradient id="footer-ink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#FFDEC7" />
        </linearGradient>
      </defs>
      <text ref={textRef} className="font-pirate" fill="url(#footer-ink)" fontSize={fit.size} style={{ visibility: fit.ready ? 'visible' : 'hidden' }}>
        <textPath href="#footer-arch" startOffset={`${fit.offset}%`}>
          {WORD.split('').map((c, i) => <tspan key={i} className="footer-letter" style={{ '--l': i } as CSSProperties}>{c}</tspan>)}
        </textPath>
      </text>
    </svg>
  )
}
