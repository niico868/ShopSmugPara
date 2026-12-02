import { useEffect, useRef } from 'react'

/**
 * Product photos fade in as they scroll into view, travelling the same way the page is moving: scrolling down, they
 * rise up from below; scrolling back up, they drop in from above. One shared observer watches every photo.
 * The look is in index.css (.reveal). Reduced motion shows everything straight away.
 */

let lastY = typeof window === 'undefined' ? 0 : window.scrollY
let goingUp = false
let observer: IntersectionObserver | null = null

function watcher() {
  if (observer) return observer
  window.addEventListener('scroll', () => {
    const y = window.scrollY
    if (Math.abs(y - lastY) > 2) goingUp = y < lastY
    lastY = y
  }, { passive: true })
  observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const el = e.target as HTMLElement
      if (e.isIntersecting) {
        el.classList.add('is-in')
      } else {
        // Off screen again: get ready to come in from whichever edge the page will bring it back through.
        // Above the viewport means the visitor scrolled down past it, so it returns from above on the way up.
        const above = e.boundingClientRect.bottom <= (e.rootBounds?.top ?? 0)
        el.dataset.from = above ? 'above' : 'below'
        el.classList.remove('is-in')
      }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
  return observer
}

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { el.classList.add('is-in'); return }
    el.dataset.from = goingUp ? 'above' : 'below'
    const io = watcher()
    io.observe(el)
    return () => io.unobserve(el)
  }, [])
  return ref
}
