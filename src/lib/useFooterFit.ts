import { useCallback, useLayoutEffect, useRef, useState } from 'react'

/**
 * Fits the desktop footer to the screen (owner, 28 Dec 2026): when you reach the bottom of a page the whole footer,
 * from the logo down to the copyright line, is on screen under the top bar, whatever the window's size.
 *
 * - The footer is exactly as tall as the space under the sticky header (`--fit-h`).
 * - The big "Smugglers Paradise" wordmark takes the height that's left (`--wm-h`): full size when there's room,
 *   smaller on short windows, never below a readable floor.
 * - The row of text columns sits on top of the wordmark (a spacer above takes any spare room), so on tall windows it
 *   drops into the free space above it, keeping a healthy gap; on short windows it's pushed up as far as needed. The
 *   column titles stay level along the row's top (owner, 28 Dec 2026); shorter columns leave their room below.
 * - On short windows the "Get in touch" column (the tallest) hands some of its links to the Shop and Help columns
 *   (`compact`), and every piece glides to its new place (a FLIP animation, slow and eased).
 * Phones (under 768px) keep their own stacked footer: nothing here applies there.
 *
 * Markup contract (see the footer in components/Layout):
 * - `data-fit-cols` on the grid of columns, `data-fit-col` on each column, `data-fit-word` on the wordmark's box,
 *   `data-fit-foot` on the copyright line.
 * - `data-move` on each piece that changes column, with `data-flip="<unique key>"` on every piece that should glide.
 */
const DESKTOP = '(min-width: 768px)'
const WORD_RATIO = 170 / 1000 // the wordmark drawing's height over its width (its viewBox)
const WORD_MAX_W = 1400 // widest the wordmark gets
const WORD_FLOOR = 76 // never smaller than this (px tall), even on very short windows
const ENTER_COMPACT = 0.8 // go compact once the wordmark would fall under 80% of its full size...
const LEAVE_COMPACT = 0.88 // ...and back once the full layout leaves it 88% (a gap, so it never flickers)
const GROUP_GAP = 12 // space above the links that move into the Shop and Help columns (Tailwind pt-3)
const GLIDE_MS = 900

export function useFooterFit() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)
  const before = useRef<Map<string, DOMRect> | null>(null)

  const fit = useCallback(() => {
    const el = ref.current
    if (!el) return
    const desktop = window.matchMedia(DESKTOP).matches
    if (!desktop) {
      el.style.removeProperty('--fit-h')
      el.style.removeProperty('--wm-h')
      if (compactRef.current) go(false)
      return
    }
    const header = document.querySelector('header')
    const avail = Math.max(0, window.innerHeight - (header ? header.getBoundingClientRect().height : 0))

    const cols = el.querySelector<HTMLElement>('[data-fit-cols]')
    const word = el.querySelector<HTMLElement>('[data-fit-word]')
    const foot = el.querySelector<HTMLElement>('[data-fit-foot]')
    if (!cols || !word || !foot) return
    const colEls = Array.from(cols.querySelectorAll<HTMLElement>('[data-fit-col]'))
    const cs = getComputedStyle(cols)
    const fixed = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + foot.offsetHeight

    // Column heights now, and in the other arrangement: the pieces that move have the same height wherever they sit.
    const now = colEls.map((c) => c.offsetHeight)
    const moving = Array.from(cols.querySelectorAll<HTMLElement>('[data-move]')).map((m) => ({
      to: Number(m.dataset.move),
      h: m.offsetHeight - (compactRef.current && m.hasAttribute('data-move-first') ? GROUP_GAP : 0),
      first: m.hasAttribute('data-move-first'),
    }))
    const home = colEls.length - 1 // the pieces live in the last column ("Get in touch") when not compact
    const other = now.slice()
    for (const m of moving) {
      const extra = m.h + (m.first ? GROUP_GAP : 0)
      if (compactRef.current) { other[m.to] -= extra; other[home] += m.h } else { other[m.to] += extra; other[home] -= m.h }
    }
    const colsFull = Math.max(...(compactRef.current ? other : now))
    const colsCompact = Math.max(...(compactRef.current ? now : other))

    const ws = getComputedStyle(word)
    const full = Math.min(word.clientWidth - parseFloat(ws.paddingLeft) - parseFloat(ws.paddingRight), WORD_MAX_W) * WORD_RATIO
    const room = (c: number) => avail - fixed - c
    const keepFull = room(colsFull) >= full * (compactRef.current ? LEAVE_COMPACT : ENTER_COMPACT)
    const nextCompact = !keepFull && room(colsCompact) > room(colsFull)
    const wm = Math.max(Math.min(WORD_FLOOR, full), Math.min(full, room(nextCompact ? colsCompact : colsFull)))

    el.style.setProperty('--fit-h', `${Math.round(avail)}px`)
    el.style.setProperty('--wm-h', `${Math.floor(wm)}px`)
    if (nextCompact !== compactRef.current) go(nextCompact)
  }, [])

  // Remembers where every piece is, then switches arrangement; the layout effect below glides them to their new spots.
  const go = (next: boolean) => {
    const el = ref.current
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      before.current = new Map(Array.from(el.querySelectorAll<HTMLElement>('[data-flip]')).map((n) => [n.dataset.flip!, n.getBoundingClientRect()]))
    }
    compactRef.current = next
    setCompact(next)
  }

  useLayoutEffect(() => {
    const el = ref.current
    const first = before.current
    before.current = null
    // Tell the footer stage (components/RiseFooter) its pieces moved, so the pointer light finds them again.
    window.dispatchEvent(new Event('footer:relayout'))
    if (!el || !first) return
    // The wordmark's size depends on the arrangement, so settle it first; then every piece starts where it was.
    fit()
    const pieces = Array.from(el.querySelectorAll<HTMLElement>('[data-flip]'))
    const moved: HTMLElement[] = []
    for (const n of pieces) {
      const a = first.get(n.dataset.flip!)
      if (!a) continue
      n.style.transition = 'none'
      n.style.translate = '0 0'
      const b = n.getBoundingClientRect()
      const dx = a.left - b.left, dy = a.top - b.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      n.style.translate = `${dx}px ${dy}px`
      moved.push(n)
    }
    if (!moved.length) return
    void el.offsetWidth // lock in the starting spots before gliding
    for (const n of moved) {
      n.style.transition = `translate ${GLIDE_MS}ms cubic-bezier(.65, 0, .35, 1)` // SMOOTH, from marketing/MOTION-GRAPHICS.md
      n.style.translate = '0 0'
    }
    const t = window.setTimeout(() => moved.forEach((n) => { n.style.transition = ''; n.style.translate = '' }), GLIDE_MS + 60)
    return () => window.clearTimeout(t)
  }, [compact, fit])

  useLayoutEffect(() => {
    fit()
    let raf = 0
    const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fit() }) }
    window.addEventListener('resize', soon)
    const ro = new ResizeObserver(soon)
    const header = document.querySelector('header')
    if (header) ro.observe(header)
    if (ref.current) ro.observe(ref.current.querySelector('[data-fit-cols]') ?? ref.current)
    document.fonts?.ready.then(soon)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', soon); ro.disconnect() }
  }, [fit])

  return { ref, compact }
}
