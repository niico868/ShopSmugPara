import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useSound } from '../lib/sound'
import { listProducts } from '../lib/api'
import { CHARACTER_CATEGORY } from '../lib/character'
import { cx } from '../lib/format'

/**
 * The header's speaker button: pause or resume the soundtrack.
 * While the song plays it is a baby blue speaker. Right after someone enters through the intro it glows and
 * pulses five times, so they know where to turn the sound off.
 */
export function SoundToggle({ className }: { className?: string }) {
  const { on, play, stop, cue } = useSound()
  return (
    <button onClick={() => (on ? stop() : play())} className={cx(className, on && 'text-[#7cc8f2]')} aria-label={on ? 'Turn sound off' : 'Turn sound on'} title={on ? 'Sound on' : 'Sound off'}>
      {/* Keyed on the cue so the five pulses replay each time the intro starts the song. */}
      <span key={cue} className={cx('block', on && cue > 0 && 'speaker-cue')}>
        {on ? <Volume2 size={20} strokeWidth={2.25} /> : <VolumeX size={20} />}
      </span>
    </button>
  )
}

// ---------------------------------------------------------------------------------------------------------------
// The intro: black screen, white logo, a loading bar while the shop's photos download. When it's done the bar
// folds away and the logo starts to breathe and send out rings. Tapping it starts the song (the browser counts the
// tap as permission to play sound) and the screen shutters open onto the site.
// ---------------------------------------------------------------------------------------------------------------

const MIN_MS = 1400 // the bar never finishes faster than this, so it reads as a moment, not a flicker
const MAX_MS = 7000 // slow connections: stop waiting and let them in
const MAX_PHOTOS = 32

/** Photos and fonts the shop shows first, fetched now so cards appear complete instead of loading one by one. */
function preload(onStep: (done: number, total: number) => void): Promise<void> {
  let done = 0
  let total = 1 // the fonts
  const tick = () => { done++; onStep(done, total) }
  const fonts = (document.fonts?.ready ?? Promise.resolve()).then(tick, tick)
  const photos = listProducts()
    .then((all) => {
      const srcs = [...new Set(all.filter((p) => p.category !== CHARACTER_CATEGORY).flatMap((p) => [p.image_url, p.images?.[0]]).filter(Boolean) as string[])].slice(0, MAX_PHOTOS)
      total += srcs.length
      onStep(done, total)
      return Promise.all(srcs.map((src) => new Promise<void>((resolve) => {
        const img = new Image()
        // Same request mode as the cards' photo measuring (lib/photoFit, lib/onWhite), so the browser reuses it.
        img.crossOrigin = 'anonymous'
        img.decoding = 'async'
        img.onload = img.onerror = () => { tick(); resolve() }
        img.src = src
      })))
    })
    .catch(() => undefined)
  return Promise.all([fonts, photos]).then(() => undefined)
}

/** Shown once per browsing session (owner, 2 Dec 2026): a refresh or another tab in the same session skips it. */
const SEEN = 'sp.intro'
const seen = () => { try { return sessionStorage.getItem(SEEN) === '1' } catch { return false } }
const markSeen = () => { try { sessionStorage.setItem(SEEN, '1') } catch { /* storage blocked: it just shows again */ } }

/** Skipped once seen this session, in the admin panel, and with ?intro=off (used for screenshots). */
const wanted = () => {
  if (typeof window === 'undefined') return false
  const { pathname, search } = window.location
  return !pathname.startsWith('/admin') && !/[?&]intro=off\b/.test(search) && !seen()
}

type Stage = 'loading' | 'ready' | 'leaving' | 'gone'

export function Intro() {
  const [stage, setStage] = useState<Stage>(() => (wanted() ? 'loading' : 'gone'))
  const [shown, setShown] = useState(0) // 0..1, eased toward the real progress
  const target = useRef(0)
  const play = useSound((s) => s.play)
  const enterBtn = useRef<HTMLButtonElement>(null)

  // Load, and drive the bar.
  useEffect(() => {
    if (stage !== 'loading') return
    const start = performance.now()
    let finished = false
    preload((d, t) => { target.current = Math.max(target.current, d / t) }).then(() => { finished = true })
    let raf = 0
    let value = 0
    const frame = (now: number) => {
      const age = now - start
      // Never let the bar run ahead of the clock's minimum, and fill it on time on slow links.
      const real = finished ? 1 : target.current * 0.96
      const goal = age >= MAX_MS ? 1 : Math.min(real, age / MIN_MS)
      value += (goal - value) * 0.12
      if (goal >= 1 && value > 0.995) value = 1
      setShown(value)
      if (value >= 1) { setStage('ready'); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [stage])

  // No scrolling behind the curtain.
  useEffect(() => {
    if (stage === 'gone') return
    const html = document.documentElement
    const was = html.style.overflow
    html.style.overflow = 'hidden'
    return () => { html.style.overflow = was }
  }, [stage === 'gone'])

  useEffect(() => { if (stage === 'ready') enterBtn.current?.focus({ preventScroll: true }) }, [stage])

  const enter = (withSound: boolean) => {
    if (stage !== 'ready') return
    if (withSound) play({ cue: true })
    markSeen()
    setStage('leaving')
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => setStage('gone'), reduce ? 250 : 1050)
  }

  // Escape slips in quietly.
  useEffect(() => {
    if (stage !== 'ready') return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') enter(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (stage === 'gone') return null
  const ready = stage === 'ready'
  return (
    <div className={cx('intro fixed inset-0 z-[200] grid place-items-center bg-black text-white', stage === 'leaving' && 'intro--leave')} role="dialog" aria-modal="true" aria-label="Welcome to Smugglers Paradise">
      <div className="intro-grain pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative flex flex-col items-center">
        <button
          ref={enterBtn}
          type="button"
          onClick={() => enter(true)}
          disabled={!ready}
          aria-label="Enter Smugglers Paradise with sound"
          className={cx('intro-logo relative grid place-items-center rounded-full outline-none', ready && 'intro-logo--ready cursor-pointer')}
        >
          {/* Rings that ripple out from the logo once it's ready: the cue to tap it. */}
          {ready && <><span className="intro-ring" aria-hidden /><span className="intro-ring intro-ring--late" aria-hidden /></>}
          <span className="intro-halo" aria-hidden />
          <img src="/brand/logo-mark-white.svg" alt="" draggable={false} className="intro-mark relative h-28 w-28 select-none sm:h-36 sm:w-36" />
        </button>
        {/* The loading bar. A bright head with a soft trail; it folds away once full. */}
        <div className={cx('intro-bar mt-10 h-[2px] w-44 overflow-hidden rounded-full bg-white/10 sm:w-56', ready && 'intro-bar--done')}
          role="progressbar" aria-label="Loading the shop" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shown * 100)}>
          <div className="intro-fill h-full origin-left rounded-full" style={{ transform: `scaleX(${shown})` }} />
        </div>
      </div>
      {/* For anyone who'd rather not have music: a quiet way in. */}
      {ready && (
        <button type="button" onClick={() => enter(false)} aria-label="Enter without sound" title="Enter without sound"
          className="intro-mute absolute bottom-6 right-6 rounded-full p-3 text-white/35 transition hover:text-white/80 focus-visible:text-white">
          <VolumeX size={18} />
        </button>
      )}
    </div>
  )
}
