import { Link, type LinkProps } from 'react-router-dom'

/**
 * A button shaped like a pirogue (the Caribbean fishing boat) seen from above:
 * a long hull that tapers to a pointed tip at both ends, with a thin gunwale line inside.
 * The hull is an SVG drawn to the button's width, so the tips stay sharp on short and long labels.
 * Owner, 10 Dec 2026: the homepage hero buttons are pirogues instead of pills.
 */
/** The hull outline for a button `w` px wide and 40 px tall. The pointed tips keep the same length at any width. */
function hull(w: number, inset = 0) {
  const t = 34 - inset * 0.4 // tip length
  const top = 2 + inset, bot = 38 - inset, l = inset * 1.6, r = w - inset * 1.6
  return `M${l} 20 C${l + t * 0.3} 13, ${l + t * 0.55} ${top + 1}, ${l + t + 12} ${top} L${r - t - 12} ${top} C${r - t * 0.55} ${top + 1}, ${r - t * 0.3} 13, ${r} 20 C${r - t * 0.3} 27, ${r - t * 0.55} ${bot - 1}, ${r - t - 12} ${bot} L${l + t + 12} ${bot} C${l + t * 0.55} ${bot - 1}, ${l + t * 0.3} 27, ${l} 20 Z`
}

const LOOK = {
  solid: { hull: 'fill-white group-hover:fill-acid', line: 'stroke-black/15 group-hover:stroke-white/40', text: 'text-black group-hover:text-white' },
  outline: { hull: 'fill-black/30 stroke-white group-hover:fill-white', line: 'stroke-white/30 group-hover:stroke-black/15', text: 'text-white group-hover:text-black' },
}

export function PirogueLink({ variant = 'solid', width, className = '', children, ...rest }: LinkProps & { variant?: keyof typeof LOOK; width: number }) {
  const look = LOOK[variant]
  return (
    <Link {...rest} style={{ width }} className={`group relative inline-flex h-10 shrink-0 items-center justify-center focus-visible:outline-none ${className}`}>
      <svg aria-hidden viewBox={`0 0 ${width} 40`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_6px_14px_rgba(0,0,0,.45)]">
        <path d={hull(width)} strokeWidth={1.5} className={`transition-colors duration-300 ${look.hull} group-focus-visible:stroke-acid-light`} />
        <path d={hull(width, 5)} strokeWidth={1} fill="none" className={`transition-colors duration-300 ${look.line}`} />
      </svg>
      <span className={`relative inline-flex items-center gap-2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[.2em] transition-colors duration-300 ${look.text}`}>
        {children}
      </span>
    </Link>
  )
}
